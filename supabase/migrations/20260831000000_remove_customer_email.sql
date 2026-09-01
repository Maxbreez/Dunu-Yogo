-- =============================================================================
-- Remove customer_email — it only ever existed to send order-status update
-- emails to customers, and that feature was removed (order tracking by
-- phone number replaced it, see track_order()). With no reader left, asking
-- for it at checkout was just friction with no purpose.
--
-- Drops the column and reverts place_order() to its pre-email 5-arg
-- signature — keeping every security-hardening check added since (receipt
-- must be a real, unused upload) intact.
-- =============================================================================

drop function if exists public.place_order(text, text, text, text, jsonb, text);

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
  'real, not-yet-used upload in the payment-receipts bucket.';

revoke all on function public.place_order(text, text, text, jsonb, text) from public;
grant execute on function public.place_order(text, text, text, jsonb, text) to anon, authenticated;

alter table public.orders drop column if exists customer_email;
