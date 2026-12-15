-- Phase 1, task 3: accounts and database.
-- Tables for users, saved places, saved trips, settings, fuel prices, fare changes
-- and push subscriptions. Row-level security is on for every table: a signed-in
-- user can only read and change their own rows. Prices are readable by everyone
-- once approved, and only the server (service role) can write them.

-- ---------------------------------------------------------------- users

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) <= 80),
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);
comment on table public.profiles is 'One row per Hop account, created when someone first signs in.';

-- A profile appears as soon as someone signs up
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Used by policies. security definer so it can read profiles without looping through RLS.
create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select p.is_admin from public.profiles p where p.id = (select auth.uid())), false);
$$;

-- ---------------------------------------------------------------- saved places

create table public.saved_places (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('home', 'work', 'other')),
  label text not null check (char_length(label) between 1 and 60),
  place_id text not null check (char_length(place_id) <= 80),
  created_at timestamptz not null default now(),
  unique (user_id, kind, label)
);
create index saved_places_user_idx on public.saved_places (user_id);
-- Only one home and one work per person
create unique index saved_places_one_home_work on public.saved_places (user_id, kind) where kind in ('home', 'work');

-- ---------------------------------------------------------------- saved trips

create table public.saved_trips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  from_place text not null check (char_length(from_place) <= 80),
  to_place text not null check (char_length(to_place) <= 80),
  -- Usual leave time, HH:MM in Lagos time
  leave_at text not null check (leave_at ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  created_at timestamptz not null default now(),
  unique (user_id, from_place, to_place)
);
create index saved_trips_user_idx on public.saved_trips (user_id);

-- ---------------------------------------------------------------- settings

create table public.settings (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  theme text not null default 'system' check (theme in ('system', 'light', 'dark')),
  lang text not null default 'en' check (lang in ('en', 'pcm', 'yo', 'ig', 'ha')),
  cowry boolean not null default true,
  notify_jams boolean not null default true,
  notify_leave boolean not null default false,
  notify_bookings boolean not null default true,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- fuel prices (task 1)

create table public.fuel_prices (
  id uuid primary key default gen_random_uuid(),
  -- Naira per litre of petrol in Lagos. Outside this range is treated as a bad reading.
  price_per_litre numeric(7, 2) not null check (price_per_litre between 700 and 2500),
  checked_on date not null,
  -- [{ "url": "...", "title": "...", "seen": "2026-12-15" }]
  sources jsonb not null default '[]'::jsonb check (jsonb_typeof(sources) = 'array'),
  status text not null default 'pending' check (status in ('pending', 'live', 'rejected')),
  note text,
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  decided_by uuid references auth.users (id) on delete set null
);
create index fuel_prices_live_idx on public.fuel_prices (checked_on desc) where status = 'live';

-- ---------------------------------------------------------------- fare changes (tasks 1, 2 and 5)

create table public.fare_changes (
  id uuid primary key default gen_random_uuid(),
  mode text not null check (mode in ('brt', 'rail', 'danfo', 'keke', 'ride', 'rental', 'fuel_index')),
  summary text not null check (char_length(summary) <= 300),
  -- The new fares or the rule, e.g. { "increasePct": 13, "roundTo": 10 }
  change jsonb not null,
  starts_on date,
  source_url text,
  -- Who proposed it: the LAMATA watcher, an admin, or a rider's report
  origin text not null default 'admin' check (origin in ('watcher', 'admin', 'rider')),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'reverted')),
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  decided_at timestamptz,
  decided_by uuid references auth.users (id) on delete set null
);
create index fare_changes_status_idx on public.fare_changes (status, created_at desc);

-- ---------------------------------------------------------------- push subscriptions (task 7)

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now()
);
create index push_subscriptions_user_idx on public.push_subscriptions (user_id);

-- ---------------------------------------------------------------- row-level security

alter table public.profiles enable row level security;
alter table public.saved_places enable row level security;
alter table public.saved_trips enable row level security;
alter table public.settings enable row level security;
alter table public.fuel_prices enable row level security;
alter table public.fare_changes enable row level security;
alter table public.push_subscriptions enable row level security;

-- Profiles: read and rename your own. Nobody can make themselves an admin from the app.
create policy "Read own profile" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy "Update own profile" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
revoke update on public.profiles from authenticated;
grant update (display_name) on public.profiles to authenticated;

-- Your own saved places, trips, settings and push subscriptions only
create policy "Own saved places" on public.saved_places
  for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Own saved trips" on public.saved_trips
  for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Own settings" on public.settings
  for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Own push subscriptions" on public.push_subscriptions
  for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Prices: everyone sees live prices, admins see and decide everything.
-- The daily job and the LAMATA watcher write with the service role, which skips RLS.
create policy "Anyone reads live fuel prices" on public.fuel_prices
  for select to anon, authenticated using (status = 'live');
create policy "Admins read all fuel prices" on public.fuel_prices
  for select to authenticated using ((select public.is_admin()));
create policy "Admins decide fuel prices" on public.fuel_prices
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Anyone reads approved fare changes" on public.fare_changes
  for select to anon, authenticated using (status = 'approved');
create policy "Admins read all fare changes" on public.fare_changes
  for select to authenticated using ((select public.is_admin()));
create policy "Admins add fare changes" on public.fare_changes
  for insert to authenticated with check ((select public.is_admin()));
create policy "Admins decide fare changes" on public.fare_changes
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- is_admin() is for policies only
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
