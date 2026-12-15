-- Fixes from the Supabase security and performance advisors.

-- 1. is_admin() was callable through the API (/rest/v1/rpc/is_admin). Move it to a
--    private schema the API doesn't expose; policies can still use it.
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select p.is_admin from public.profiles p where p.id = (select auth.uid())), false);
$$;
revoke execute on function private.is_admin() from public, anon;
grant execute on function private.is_admin() to authenticated;

-- 2. One read policy per role on the price tables instead of two.
drop policy "Anyone reads live fuel prices" on public.fuel_prices;
drop policy "Admins read all fuel prices" on public.fuel_prices;
drop policy "Admins decide fuel prices" on public.fuel_prices;
create policy "Anyone reads live fuel prices" on public.fuel_prices
  for select to anon using (status = 'live');
create policy "Signed-in read live fuel prices, admins read all" on public.fuel_prices
  for select to authenticated using (status = 'live' or (select private.is_admin()));
create policy "Admins decide fuel prices" on public.fuel_prices
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

drop policy "Anyone reads approved fare changes" on public.fare_changes;
drop policy "Admins read all fare changes" on public.fare_changes;
drop policy "Admins add fare changes" on public.fare_changes;
drop policy "Admins decide fare changes" on public.fare_changes;
create policy "Anyone reads approved fare changes" on public.fare_changes
  for select to anon using (status = 'approved');
create policy "Signed-in read approved fare changes, admins read all" on public.fare_changes
  for select to authenticated using (status = 'approved' or (select private.is_admin()));
create policy "Admins add fare changes" on public.fare_changes
  for insert to authenticated with check ((select private.is_admin()));
create policy "Admins decide fare changes" on public.fare_changes
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

drop function public.is_admin();

-- 3. Indexes for the foreign keys that had none.
create index fare_changes_created_by_idx on public.fare_changes (created_by);
create index fare_changes_decided_by_idx on public.fare_changes (decided_by);
create index fuel_prices_decided_by_idx on public.fuel_prices (decided_by);
