-- =============================================================================
-- Dunu Yogo — core e-commerce schema
-- Tables: products, orders, order_items, admin_users
-- Storage: product-images (public), payment-receipts (private)
--
-- Customers never insert into orders/order_items directly (no grant for
-- anon/authenticated at all) — checkout goes through place_order() below,
-- which reads real prices/stock and computes the total itself. Stock gets
-- reserved atomically there too, and a trigger (section 5) handles status
-- transitions and gives stock back if an order is rejected/cancelled.
--
-- Idempotent throughout (IF NOT EXISTS / DROP ... IF EXISTS / ON CONFLICT
-- DO NOTHING) so re-running this by accident is harmless.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. TABLES
-- -----------------------------------------------------------------------------

create table if not exists public.products (
  id            uuid primary key default gen_random_uuid(),
  name          text not null check (char_length(trim(name)) > 0),
  description   text,
  price         numeric(10, 2) not null check (price >= 0),
  image_url     text,
  category      text,
  stock         integer not null default 0 check (stock >= 0),
  is_available  boolean not null default true,
  created_at    timestamptz not null default now()
);

comment on table public.products is
  'Yogurt products available in the storefront.';

create table if not exists public.orders (
  id                uuid primary key default gen_random_uuid(),
  customer_name     text not null check (char_length(trim(customer_name)) > 0),
  customer_phone    text not null check (char_length(trim(customer_phone)) > 0),
  delivery_address  text not null check (char_length(trim(delivery_address)) > 0),
  -- Computed by place_order() from products.price — never client-supplied.
  total_amount      numeric(10, 2) not null check (total_amount >= 0),
  -- Only manual Mobile Money for now.
  payment_method    text not null default 'mobile_money'
                     check (payment_method = 'mobile_money'),
  -- pending = awaiting review, verified/rejected = admin decided.
  payment_status    text not null default 'pending'
                     check (payment_status in ('pending', 'verified', 'rejected')),
  -- Path in the private payment-receipts bucket, not a public URL.
  receipt_path      text not null check (char_length(trim(receipt_path)) > 0),
  order_status      text not null default 'pending'
                     check (order_status in ('pending', 'confirmed', 'preparing',
                                              'out_for_delivery', 'delivered', 'cancelled')),
  -- Flips true once stock reserved for this order has been given back
  -- (trg_handle_order_status_change, section 5) — keeps a rejection +
  -- later cancellation from double-restoring the same order.
  stock_restored    boolean not null default false,
  created_at        timestamptz not null default now()
);

comment on table public.orders is
  'Guest-checkout orders, created only via place_order() below, so '
  'total_amount always reflects real product prices.';
comment on column public.orders.receipt_path is
  'Object path in the private "payment-receipts" storage bucket, not a public URL.';
comment on column public.orders.stock_restored is
  'Set once trg_handle_order_status_change returns this order''s stock, so '
  'it can''t happen twice.';

create table if not exists public.order_items (
  id          uuid primary key default gen_random_uuid(),
  order_id    uuid not null references public.orders(id) on delete cascade,
  -- RESTRICT so an ordered product can't be hard-deleted — discontinue via
  -- is_available = false instead.
  product_id  uuid not null references public.products(id) on delete restrict,
  quantity    integer not null check (quantity > 0),
  -- Copied from products.price at order time, not client-supplied, so it
  -- stays accurate even after the product's price changes later.
  unit_price  numeric(10, 2) not null check (unit_price >= 0)
);

comment on table public.order_items is
  'Line items for each order. unit_price is copied from products.price by '
  'place_order(); customers cannot set it directly.';

-- Admins are regular Supabase Auth users listed here too — no public way to
-- add a row, has to be done manually via the SQL Editor or service_role.
create table if not exists public.admin_users (
  id          uuid primary key references auth.users(id) on delete cascade,
  email       text not null unique check (char_length(trim(email)) > 0),
  created_at  timestamptz not null default now()
);

comment on table public.admin_users is
  'Allow-list of Supabase Auth users who are store administrators.';


-- -----------------------------------------------------------------------------
-- 2. INDEXES
-- -----------------------------------------------------------------------------

create index if not exists idx_products_category      on public.products (category);
create index if not exists idx_products_is_available   on public.products (is_available);

create index if not exists idx_orders_order_status     on public.orders (order_status);
create index if not exists idx_orders_payment_status    on public.orders (payment_status);
create index if not exists idx_orders_created_at        on public.orders (created_at desc);

create index if not exists idx_order_items_order_id    on public.order_items (order_id);
create index if not exists idx_order_items_product_id  on public.order_items (product_id);


-- -----------------------------------------------------------------------------
-- 3. is_admin() helper
--
-- SECURITY DEFINER so it can check admin_users without the caller needing
-- direct SELECT on it (keeps the admin list private, avoids RLS recursion).
-- -----------------------------------------------------------------------------

create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from public.admin_users au
    where au.id = auth.uid()
  );
$$;

comment on function public.is_admin() is
  'True if the currently authenticated user is a store administrator.';

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;


-- -----------------------------------------------------------------------------
-- 4. place_order() — the only way an order gets created
--
-- SECURITY DEFINER since anon/authenticated have no direct INSERT on
-- orders/order_items. Client sends product IDs + quantities only; price and
-- total always come from public.products here. Stock gets locked and
-- decremented in the same pass, so two concurrent orders can't both grab
-- the last unit.
--
-- p_items shape: [{"product_id": "<uuid>", "quantity": 2}, ...]
-- -----------------------------------------------------------------------------

drop function if exists public.place_order(text, text, text, jsonb, text);

create or replace function public.place_order(
  p_customer_name     text,
  p_customer_phone    text,
  p_delivery_address  text,
  p_items             jsonb,
  p_receipt_path      text
)
returns table (order_id uuid, total_amount numeric)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order_id    uuid;
  v_total       numeric(10, 2) := 0;
  v_item        jsonb;
  v_product_id  uuid;
  v_quantity    integer;
  v_unit_price  numeric(10, 2);
  v_stock       integer;
  v_available   boolean;
begin
  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'An order must include at least one item.';
  end if;

  if coalesce(trim(p_receipt_path), '') = '' then
    raise exception 'A payment receipt is required.';
  end if;

  -- Order shell first, total filled in once every item is priced.
  -- payment_status/order_status stay at their 'pending' defaults.
  insert into public.orders (
    customer_name, customer_phone, delivery_address, total_amount, receipt_path
  )
  values (
    p_customer_name, p_customer_phone, p_delivery_address, 0, p_receipt_path
  )
  returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_product_id := (v_item ->> 'product_id')::uuid;
    v_quantity   := (v_item ->> 'quantity')::integer;

    if v_quantity is null or v_quantity <= 0 then
      raise exception 'Quantity must be greater than zero (product %).', v_product_id;
    end if;

    -- Lock the row so a concurrent order can't oversell the same stock, and
    -- read the real price here rather than trust the caller.
    select price, stock, is_available
      into v_unit_price, v_stock, v_available
      from public.products
      where id = v_product_id
      for update;

    if not found then
      raise exception 'Product % does not exist.', v_product_id;
    end if;
    if not v_available then
      raise exception 'Product % is not currently available.', v_product_id;
    end if;
    if v_stock < v_quantity then
      raise exception 'Not enough stock for product %.', v_product_id;
    end if;

    insert into public.order_items (order_id, product_id, quantity, unit_price)
    values (v_order_id, v_product_id, v_quantity, v_unit_price);

    -- The stock >= 0 check constraint is a backstop; the guard above
    -- already rules out going negative in normal operation.
    update public.products
      set stock = stock - v_quantity
      where id = v_product_id;

    v_total := v_total + (v_unit_price * v_quantity);
  end loop;

  update public.orders
    set total_amount = v_total
    where id = v_order_id;

  return query select v_order_id, v_total;
end;
$$;

comment on function public.place_order(text, text, text, jsonb, text) is
  'Creates an order, reserves stock and computes the total, all from '
  'public.products — never from the caller.';

revoke all on function public.place_order(text, text, text, jsonb, text) from public;
grant execute on function public.place_order(text, text, text, jsonb, text) to anon, authenticated;


-- -----------------------------------------------------------------------------
-- 5. Order status/payment transitions + stock restoration
--
-- Two jobs, in order, so stock never gets restored off an invalid change:
--   a) validate the transition (payment: pending -> verified/rejected only;
--      order: forward through the fulfillment sequence, or -> cancelled
--      from anything before delivered — delivered/cancelled are terminal).
--   b) restore stock exactly once (via stock_restored) when a payment gets
--      rejected or an order gets cancelled.
--
-- Runs as invoker, not SECURITY DEFINER — only admins can update orders at
-- all (RLS below), and they already have UPDATE on products.
-- -----------------------------------------------------------------------------

create or replace function public.handle_order_status_change()
returns trigger
language plpgsql
as $$
declare
  v_fulfillment_sequence  text[] := array['pending', 'confirmed', 'preparing',
                                           'out_for_delivery', 'delivered'];
  v_old_rank  int;
  v_new_rank  int;
begin
  -- Payment: pending -> verified/rejected only, then final.
  if new.payment_status is distinct from old.payment_status then
    if old.payment_status <> 'pending' then
      raise exception 'Payment status cannot be changed once it is ''%''.', old.payment_status;
    end if;
    if new.payment_status not in ('verified', 'rejected') then
      raise exception 'Invalid payment status transition: % -> %.', old.payment_status, new.payment_status;
    end if;
  end if;

  -- Order status: forward-only through the sequence (skipping ahead is
  -- fine), or cancel from anything pre-delivery. Both endpoints are final.
  if new.order_status is distinct from old.order_status then
    if old.order_status in ('delivered', 'cancelled') then
      raise exception 'Order status cannot be changed once it is ''%''.', old.order_status;
    end if;

    if new.order_status <> 'cancelled' then
      v_old_rank := array_position(v_fulfillment_sequence, old.order_status);
      v_new_rank := array_position(v_fulfillment_sequence, new.order_status);
      if v_new_rank is null or v_old_rank is null or v_new_rank <= v_old_rank then
        raise exception 'Invalid order status transition: % -> %.', old.order_status, new.order_status;
      end if;
    end if;
  end if;

  -- Restore reserved stock exactly once.
  if not old.stock_restored
     and (new.payment_status = 'rejected' or new.order_status = 'cancelled')
  then
    -- Aggregate by product first — a plain UPDATE ... FROM join would only
    -- apply one row if the same product appears as multiple line items,
    -- under-restoring silently.
    update public.products p
      set stock = p.stock + agg.total_quantity
      from (
        select product_id, sum(quantity) as total_quantity
        from public.order_items
        where order_id = new.id
        group by product_id
      ) agg
      where agg.product_id = p.id;

    new.stock_restored := true;
  end if;

  return new;
end;
$$;

comment on function public.handle_order_status_change() is
  'Validates payment_status/order_status transitions (a delivered order can '
  'never be cancelled) and restores reserved stock exactly once when a '
  'payment is rejected or an order is cancelled before fulfillment.';

drop trigger if exists trg_handle_order_status_change on public.orders;
create trigger trg_handle_order_status_change
  before update on public.orders
  for each row
  execute function public.handle_order_status_change();


-- -----------------------------------------------------------------------------
-- 6. Row Level Security
-- -----------------------------------------------------------------------------

alter table public.products    enable row level security;
alter table public.orders      enable row level security;
alter table public.order_items enable row level security;
alter table public.admin_users enable row level security;

-- Supabase doesn't auto-grant new tables to anon/authenticated — RLS alone
-- isn't enough, the role needs the underlying GRANT too. These set the
-- ceiling; policies below narrow it further per row.
grant usage on schema public to anon, authenticated;

grant select                 on public.products    to anon, authenticated;
grant insert, update, delete on public.products    to authenticated;

-- No INSERT/DELETE on orders/order_items for anyone — creation only
-- happens through place_order(), and orders get cancelled, not deleted.
grant select, update on public.orders      to authenticated;
grant select, update on public.order_items to authenticated;

-- admin_users has no insert/update/delete grants at all — managed only via
-- the SQL Editor or service_role.
grant select on public.admin_users to authenticated;


-- ---- products ---------------------------------------------------------------

drop policy if exists "products_select_public" on public.products;
create policy "products_select_public"
  on public.products
  for select
  to anon, authenticated
  using (is_available = true);

-- "for all" also lets an admin see unavailable products and is the only
-- way price/stock get changed at the table level.
drop policy if exists "products_admin_all" on public.products;
create policy "products_admin_all"
  on public.products
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());


-- ---- orders / order_items ----------------------------------------------
-- Admin-only — no customer-facing SELECT path onto either table exists, so
-- there's no way to read someone else's order.

drop policy if exists "orders_admin_all" on public.orders;
create policy "orders_admin_all"
  on public.orders
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "order_items_admin_all" on public.order_items;
create policy "order_items_admin_all"
  on public.order_items
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());


-- ---- admin_users ----------------------------------------------------------

drop policy if exists "admin_users_select_self_or_admin" on public.admin_users;
create policy "admin_users_select_self_or_admin"
  on public.admin_users
  for select
  to authenticated
  using (id = auth.uid() or public.is_admin());

-- No insert/update/delete policies — membership changes go through the SQL
-- Editor or service_role only.


-- -----------------------------------------------------------------------------
-- 7. Storage buckets
-- -----------------------------------------------------------------------------

-- Two buckets: product-images (public), payment-receipts (private).
--
-- Supabase blocks direct DELETE on storage.buckets/objects, so bucket
-- creation here only ever uses ON CONFLICT DO NOTHING — removing a bucket
-- has to go through the dashboard/Storage API, not a migration.
--
-- 'receipts' was an earlier, since-abandoned bucket name — dropping its
-- policies here, but leaving the bucket row itself alone (delete manually
-- via the dashboard if you want it gone).
drop policy if exists "receipts_insert_public" on storage.objects;
drop policy if exists "receipts_manage_admin" on storage.objects;

-- Product photos: public read, admin-only write.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880,
        array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "product_images_select_public" on storage.objects;
create policy "product_images_select_public"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'product-images');

drop policy if exists "product_images_write_admin" on storage.objects;
create policy "product_images_write_admin"
  on storage.objects
  for all
  to authenticated
  using (bucket_id = 'product-images' and public.is_admin())
  with check (bucket_id = 'product-images' and public.is_admin());

-- Payment receipts: PRIVATE. A customer can upload one at checkout but
-- can never read/list/replace/delete it afterward — only an admin can.
-- Same ON CONFLICT DO NOTHING as above; change bucket settings via the
-- dashboard, not this file.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('payment-receipts', 'payment-receipts', false, 6291456, -- ~6 MB
        array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "payment_receipts_insert_public" on storage.objects;
create policy "payment_receipts_insert_public"
  on storage.objects
  for insert
  to anon, authenticated
  with check (bucket_id = 'payment-receipts');

drop policy if exists "payment_receipts_manage_admin" on storage.objects;
create policy "payment_receipts_manage_admin"
  on storage.objects
  for all
  to authenticated
  using (bucket_id = 'payment-receipts' and public.is_admin())
  with check (bucket_id = 'payment-receipts' and public.is_admin());
