-- =============================================================================
-- Closes two gaps from a security pass over the checkout flow:
--
-- 1. place_order() accepted any non-empty string as p_receipt_path with no
--    check that it pointed to a real upload, or that it hadn't already been
--    used elsewhere. Since anon can call this directly with the (public)
--    anon key, that meant fake orders could reserve real stock with no
--    payment behind them, or one real receipt could be replayed across
--    many orders. Now: the receipt has to exist in payment-receipts, and a
--    unique index + explicit check keep it to one order each.
--
-- 2. handle_order_status_change() was missing `set search_path`, unlike
--    the other functions — closing that gap for consistency.
--
-- Also adds admin_notified_at so app/api/notify/new-order can't be replayed
-- to spam the same order's notification email.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. Each uploaded receipt can back at most one order.
-- -----------------------------------------------------------------------------

create unique index if not exists orders_receipt_path_unique_idx
  on public.orders (receipt_path);


-- -----------------------------------------------------------------------------
-- 2. place_order() — verify the receipt is real and unused before creating
--    the order or reserving stock. Signature's unchanged, so plain CREATE
--    OR REPLACE, no DROP needed.
--
--    Assumes every caller uploads a real receipt first — true today (only
--    the checkout page calls this). If a manual-order admin UI ever gets
--    added, it'll need to do the same or this check needs an exception.
-- -----------------------------------------------------------------------------

create or replace function public.place_order(
  p_customer_name     text,
  p_customer_email    text,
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

  if coalesce(trim(p_customer_email), '') = '' or p_customer_email not like '%@%.%' then
    raise exception 'A valid email address is required.';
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
    customer_name, customer_email, customer_phone, delivery_address, total_amount, receipt_path
  )
  values (
    p_customer_name, p_customer_email, p_customer_phone, p_delivery_address, 0, p_receipt_path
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

comment on function public.place_order(text, text, text, text, jsonb, text) is
  'Creates an order, reserves stock (variant-level if p_items specifies '
  'one, product-level otherwise) and computes the total — all from real '
  'database rows, never from the caller. Requires p_receipt_path to be a '
  'real, not-yet-used upload in the payment-receipts bucket.';


-- -----------------------------------------------------------------------------
-- 3. handle_order_status_change() — pin search_path, matching the other
--    functions. No behavior change.
-- -----------------------------------------------------------------------------

create or replace function public.handle_order_status_change()
returns trigger
language plpgsql
set search_path = public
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


-- -----------------------------------------------------------------------------
-- 4. admin_notified_at — caps app/api/notify/new-order to one email per
--    order instead of one per replayed request.
-- -----------------------------------------------------------------------------

alter table public.orders
  add column if not exists admin_notified_at timestamptz;

comment on column public.orders.admin_notified_at is
  'Set once the new-order admin email has been sent for this order — '
  'prevents /api/notify/new-order from re-sending it if the same request '
  'is replayed with the same orderId.';

-- service_role still needs the base grant despite bypassing RLS — scoped
-- to just this column since that's all the route needs to touch.
grant update (admin_notified_at) on public.orders to service_role;
