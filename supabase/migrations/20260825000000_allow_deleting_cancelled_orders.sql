-- =============================================================================
-- Allow deleting an order, but only once it's already cancelled.
--
-- Orders were deliberately non-deletable to keep order history intact —
-- this narrows that instead of reversing it: cancelled orders only.
-- order_items cascade-delete automatically via their existing FK, no extra
-- grant needed there.
-- =============================================================================

-- Postgres OR's multiple permissive policies together, so a narrow DELETE
-- policy alongside the old "for all" one wouldn't actually restrict
-- anything — splitting into one policy per command avoids that.
drop policy if exists "orders_admin_all" on public.orders;

drop policy if exists "orders_admin_select" on public.orders;
create policy "orders_admin_select"
  on public.orders
  for select
  to authenticated
  using (public.is_admin());

drop policy if exists "orders_admin_update" on public.orders;
create policy "orders_admin_update"
  on public.orders
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "orders_admin_delete_cancelled" on public.orders;
create policy "orders_admin_delete_cancelled"
  on public.orders
  for delete
  to authenticated
  using (public.is_admin() and order_status = 'cancelled');

grant delete on public.orders to authenticated;
