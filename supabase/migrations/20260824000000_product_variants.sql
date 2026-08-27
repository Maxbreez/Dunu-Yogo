-- =============================================================================
-- Product variants (size × sweetness), on top of the already-applied init
-- migration — gets its own file rather than editing that one.
--
-- One price/stock per product row didn't fit "one flavor, several sizes and
-- sweetness levels" without a separate product per combination (24 listings
-- for 4 actual flavors). This is additive: a product with no variants still
-- behaves exactly as before; one with variants gets ordered through a
-- specific variant instead, never the parent's own price/stock.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. product_variants
-- -----------------------------------------------------------------------------

create table if not exists public.product_variants (
  id            uuid primary key default gen_random_uuid(),
  product_id    uuid not null references public.products(id) on delete cascade,
  size          text not null check (char_length(trim(size)) > 0),
  -- 'none' for a product line that only varies by size, not sweetness.
  sweetness     text not null default 'none'
                check (sweetness in ('sweetened', 'unsweetened', 'none')),
  price         numeric(10, 2) not null check (price >= 0),
  stock         integer not null default 0 check (stock >= 0),
  is_available  boolean not null default true,
  created_at    timestamptz not null default now(),
  unique (product_id, size, sweetness)
);

comment on table public.product_variants is
  'Purchasable size/sweetness options for a product. A product with rows '
  'here is ordered through a specific variant, never through the parent '
  'product''s own price/stock.';

create index if not exists idx_product_variants_product_id
  on public.product_variants (product_id);

alter table public.product_variants enable row level security;

grant select                 on public.product_variants to anon, authenticated;
grant insert, update, delete on public.product_variants to authenticated;

drop policy if exists "product_variants_select_public" on public.product_variants;
create policy "product_variants_select_public"
  on public.product_variants
  for select
  to anon, authenticated
  using (is_available = true);

drop policy if exists "product_variants_admin_all" on public.product_variants;
create policy "product_variants_admin_all"
  on public.product_variants
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());


-- -----------------------------------------------------------------------------
-- 2. order_items — record which specific variant (if any) was ordered
-- -----------------------------------------------------------------------------

alter table public.order_items
  add column if not exists product_variant_id uuid
    references public.product_variants(id) on delete restrict;

comment on column public.order_items.product_variant_id is
  'The specific size/sweetness variant ordered, if the product has variants. '
  'Null for a product ordered directly (no variants).';

create index if not exists idx_order_items_variant_id
  on public.order_items (product_variant_id);


-- -----------------------------------------------------------------------------
-- 3. place_order() — now accepts an optional variant per item
--
-- p_items shape: [{"product_id": "<uuid>", "variant_id": "<uuid or null>",
--                   "quantity": 2}, ...]
--
-- With a variant_id, price/stock/availability come from that variant
-- instead (it has to belong to the given product_id) — still never from
-- the caller.
-- -----------------------------------------------------------------------------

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
  v_variant_id  uuid;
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
    v_variant_id := nullif(v_item ->> 'variant_id', '')::uuid;
    v_quantity   := (v_item ->> 'quantity')::integer;

    if v_quantity is null or v_quantity <= 0 then
      raise exception 'Quantity must be greater than zero (product %).', v_product_id;
    end if;

    if v_variant_id is not null then
      -- Lock the variant, confirm it actually belongs to this product, and
      -- read its real price/stock.
      select price, stock, is_available
        into v_unit_price, v_stock, v_available
        from public.product_variants
        where id = v_variant_id
          and product_id = v_product_id
        for update;

      if not found then
        raise exception 'Variant % does not exist for product %.', v_variant_id, v_product_id;
      end if;
      if not v_available then
        raise exception 'Variant % is not currently available.', v_variant_id;
      end if;
      if v_stock < v_quantity then
        raise exception 'Not enough stock for variant %.', v_variant_id;
      end if;

      insert into public.order_items (order_id, product_id, product_variant_id, quantity, unit_price)
      values (v_order_id, v_product_id, v_variant_id, v_quantity, v_unit_price);

      update public.product_variants
        set stock = stock - v_quantity
        where id = v_variant_id;
    else
      -- No variant: same behavior as the original function, priced from the
      -- product itself.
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

      insert into public.order_items (order_id, product_id, product_variant_id, quantity, unit_price)
      values (v_order_id, v_product_id, null, v_quantity, v_unit_price);

      update public.products
        set stock = stock - v_quantity
        where id = v_product_id;
    end if;

    v_total := v_total + (v_unit_price * v_quantity);
  end loop;

  update public.orders
    set total_amount = v_total
    where id = v_order_id;

  return query select v_order_id, v_total;
end;
$$;

comment on function public.place_order(text, text, text, jsonb, text) is
  'Creates an order, reserves stock (variant-level if p_items specifies '
  'one, product-level otherwise) and computes the total — all from real '
  'database rows, never from the caller.';


-- -----------------------------------------------------------------------------
-- 4. handle_order_status_change() — restore stock to the right place
--
-- Same trigger as before, updated so a rejected/cancelled order's stock
-- goes back to product_variants for items that had a variant, and to
-- products for items that didn't.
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
  if new.payment_status is distinct from old.payment_status then
    if old.payment_status <> 'pending' then
      raise exception 'Payment status cannot be changed once it is ''%''.', old.payment_status;
    end if;
    if new.payment_status not in ('verified', 'rejected') then
      raise exception 'Invalid payment status transition: % -> %.', old.payment_status, new.payment_status;
    end if;
  end if;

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

  if not old.stock_restored
     and (new.payment_status = 'rejected' or new.order_status = 'cancelled')
  then
    -- Items ordered without a variant: restore to products.stock.
    update public.products p
      set stock = p.stock + agg.total_quantity
      from (
        select product_id, sum(quantity) as total_quantity
        from public.order_items
        where order_id = new.id
          and product_variant_id is null
        group by product_id
      ) agg
      where agg.product_id = p.id;

    -- Items ordered with a variant: restore to product_variants.stock.
    update public.product_variants pv
      set stock = pv.stock + agg.total_quantity
      from (
        select product_variant_id, sum(quantity) as total_quantity
        from public.order_items
        where order_id = new.id
          and product_variant_id is not null
        group by product_variant_id
      ) agg
      where agg.product_variant_id = pv.id;

    new.stock_restored := true;
  end if;

  return new;
end;
$$;

comment on function public.handle_order_status_change() is
  'Validates payment_status/order_status transitions and restores reserved '
  'stock exactly once (to product_variants or products, whichever the item '
  'was ordered from) when a payment is rejected or an order is cancelled '
  'before fulfillment.';
