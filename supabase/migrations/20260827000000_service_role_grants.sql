-- =============================================================================
-- Grant service_role read access to the tables the notify routes need.
--
-- service_role bypasses RLS but still needs the base table GRANT — same
-- reason anon/authenticated needed explicit grants earlier. Without this,
-- the service-role client just gets "permission denied for table orders".
-- =============================================================================

grant select on public.orders        to service_role;
grant select on public.order_items   to service_role;
grant select on public.products      to service_role;
grant select on public.product_variants to service_role;
