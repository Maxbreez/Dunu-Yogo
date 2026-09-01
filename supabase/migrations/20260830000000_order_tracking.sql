-- =============================================================================
-- Self-service order tracking: order id + checkout phone in, just enough
-- for a status page out.
--
-- No customer account to check against (guest checkout), so this function
-- IS the access control — a row only comes back when both the id and the
-- phone match, and nothing else about the order (address, receipt) is
-- exposed. Phone comparison strips spaces/dashes so "024 123 4567" still
-- matches "0241234567" typed later.
-- =============================================================================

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
language sql
security definer
set search_path = public
stable
as $$
  select o.order_status, o.payment_status, o.total_amount, o.created_at
  from public.orders o
  where o.id = p_order_id
    and regexp_replace(o.customer_phone, '[\s-]', '', 'g')
      = regexp_replace(coalesce(p_customer_phone, ''), '[\s-]', '', 'g');
$$;

comment on function public.track_order(uuid, text) is
  'Guest order-status lookup by order id + checkout phone number. Returns '
  'nothing if either doesn''t match — never reveals whether the id alone is '
  'real.';

revoke all on function public.track_order(uuid, text) from public;
grant execute on function public.track_order(uuid, text) to anon, authenticated;
