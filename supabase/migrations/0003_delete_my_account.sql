-- Phase 1, task 9: people can delete their own account and everything in it.
-- Deleting the auth user cascades to profiles, saved_places, saved_trips, settings
-- and push_subscriptions. Fuel and fare reports keep the numbers but lose the link
-- to the person (created_by / decided_by are "on delete set null").

create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
begin
  if me is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  delete from auth.users where id = me;
end;
$$;

comment on function public.delete_my_account() is
  'Deletes the signed-in user and, by cascade, all of their rows. Only ever acts on auth.uid().';

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
