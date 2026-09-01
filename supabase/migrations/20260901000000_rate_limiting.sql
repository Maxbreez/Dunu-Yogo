-- =============================================================================
-- Rate limiting for the two functions anon can call directly (place_order,
-- track_order) — these go straight from the browser to Supabase's Data API,
-- never through this app's own server, so there's no middleware layer to
-- put a limiter in front of. The limit has to live inside the functions.
--
-- No new infrastructure (no Redis, no external service) — just counting
-- recent rows already in (or now added to) the database.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. place_order() — cap orders per phone number in a rolling window.
--
-- Keyed on customer_phone (normalized the same way track_order() already
-- does) rather than anything session-based, since anon calls carry no
-- identity of their own. A genuine customer has no reason to place more
-- than a few orders in 15 minutes; this only bites repeated/automated abuse.
-- Signature is unchanged, so plain CREATE OR REPLACE.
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
  v_order_id       uuid;
  v_total          numeric(10, 2) := 0;
  v_item           jsonb;
  v_product_id     uuid;
  v_variant_id     uuid;
  v_quantity       integer;
  v_unit_price     numeric(10, 2);
  v_stock          integer;
  v_available      boolean;
  v_recent_orders  integer;
begin
  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'An order must include at least one item.';
  end if;

  if coalesce(trim(p_receipt_path), '') = '' then
    raise exception 'A payment receipt is required.';
  end if;

  select count(*) into v_recent_orders
    from public.orders
    where regexp_replace(customer_phone, '[\s-]', '', 'g')
        = regexp_replace(coalesce(p_customer_phone, ''), '[\s-]', '', 'g')
      and created_at > now() - interval '15 minutes';

  if v_recent_orders >= 5 then
    raise exception 'Too many orders placed recently from this phone number. Please wait a few minutes and try again, or contact us directly.';
  end if;

  -- Has to be a real upload in the private bucket, not just any string,
  -- and not already claimed by another order.
  if not exists (
    select 1 from storage.objects
    where bucket_id = 'payment-receipts' and name = p_receipt_path
  ) then
    raise exception 'Receipt not found. Please upload your payment receipt again.';
  end if;

  if exists (select 1 from public.orders where receipt_path = p_receipt_path) then
    raise exception 'This receipt has already been used for another order.';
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
      -- Lock the variant, confirm it belongs to this product, and read its
      -- real price/stock.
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
  'database rows, never from the caller. Requires p_receipt_path to be a '
  'real, not-yet-used upload, and caps how many orders one phone number '
  'can place in 15 minutes.';


-- -----------------------------------------------------------------------------
-- 2. track_order() — cap lookup attempts per order, so a real order id
--    (which a customer's own confirmation link makes trivially available)
--    can't be used to brute-force the phone number by trial and error.
--
-- Needs a small table to count against, since track_order() itself doesn't
-- write anything today. No RLS policies on it at all — only this
-- SECURITY DEFINER function ever touches it, which runs with the table
-- owner's privileges regardless of RLS.
-- -----------------------------------------------------------------------------

create table if not exists public.order_tracking_attempts (
  id            uuid primary key default gen_random_uuid(),
  order_id      uuid not null,
  attempted_at  timestamptz not null default now()
);

comment on table public.order_tracking_attempts is
  'One row per track_order() call, used only to rate-limit lookups per '
  'order. No customer data — just which order id and when.';

create index if not exists idx_tracking_attempts_order_time
  on public.order_tracking_attempts (order_id, attempted_at desc);

alter table public.order_tracking_attempts enable row level security;

create or replace function public.track_order(
  p_order_id        uuid,
  p_customer_phone  text
)
returns table (
  order_status    text,
  payment_status  text,
  total_amount    numeric,
  created_at      timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_recent_attempts  integer;
begin
  insert into public.order_tracking_attempts (order_id) values (p_order_id);

  -- Occasional cleanup instead of on every call — this table only exists
  -- for a short rolling window's worth of counting, no reason to keep rows
  -- around, but no need to pay for a delete on every single lookup either.
  if random() < 0.05 then
    delete from public.order_tracking_attempts where attempted_at < now() - interval '1 day';
  end if;

  select count(*) into v_recent_attempts
    from public.order_tracking_attempts
    where order_id = p_order_id
      and attempted_at > now() - interval '10 minutes';

  if v_recent_attempts > 10 then
    raise exception 'Too many attempts for this order. Please wait a few minutes and try again.';
  end if;

  return query
    select o.order_status, o.payment_status, o.total_amount, o.created_at
    from public.orders o
    where o.id = p_order_id
      and regexp_replace(o.customer_phone, '[\s-]', '', 'g')
        = regexp_replace(coalesce(p_customer_phone, ''), '[\s-]', '', 'g');
end;
$$;

comment on function public.track_order(uuid, text) is
  'Guest order-status lookup by order id + checkout phone number. Returns '
  'nothing if either doesn''t match, and rejects after too many attempts '
  'against the same order id in a short window.';

revoke all on function public.track_order(uuid, text) from public;
grant execute on function public.track_order(uuid, text) to anon, authenticated;
