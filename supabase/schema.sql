-- ===========================================================================
-- Nomichi Trip Desk — database schema
-- ---------------------------------------------------------------------------
-- Run this once in the Supabase SQL editor (Dashboard > SQL Editor > New query)
-- before running seed.sql. It is safe to re-run: it drops and recreates.
--
-- Data model in one breath:
--   trips        the journeys the team sells (the CMS content)
--   profiles     one row per team member, mirrors auth.users
--   leads        a traveller enquiry, owned by a team member, tied to a trip
--   touchpoints  the call log — timestamped notes against a lead
--   lead_activity an automatic timeline of what happened to a lead
-- ===========================================================================

-- Clean slate (order matters because of foreign keys).
drop table if exists lead_activity cascade;
drop table if exists touchpoints cascade;
drop table if exists leads cascade;
drop table if exists trips cascade;
drop table if exists profiles cascade;
drop type if exists lead_status cascade;
drop type if exists group_type cascade;
drop type if exists trip_status cascade;

-- ---------------------------------------------------------------------------
-- Enums — the brief names these exact stages and groups, so we model them as
-- real Postgres types rather than free text. Bad data simply cannot be stored.
-- ---------------------------------------------------------------------------
create type trip_status as enum ('open', 'closed');

create type group_type as enum ('solo', 'friends', 'couple', 'family');

-- Pipeline: new -> contacted -> qualified -> vibe_check_sent -> confirmed
-- with not_a_fit as the exit at any point.
create type lead_status as enum (
  'new',
  'contacted',
  'qualified',
  'vibe_check_sent',
  'confirmed',
  'not_a_fit'
);

-- ---------------------------------------------------------------------------
-- profiles — a team member. Created automatically when someone signs up
-- (see the trigger at the bottom). owner_id on a lead points here.
-- ---------------------------------------------------------------------------
create table profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text not null default '',
  email       text not null default '',
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- trips — the content the team manages and the traveller browses.
-- price_inr is the price INCLUDING GST, stored in whole rupees (no floats,
-- so no rounding surprises on money).
-- ---------------------------------------------------------------------------
create table trips (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  destination  text not null,
  start_date   date not null,
  end_date     date not null,
  price_inr    integer not null check (price_inr >= 0),
  total_seats  integer not null default 0 check (total_seats >= 0),
  status       trip_status not null default 'open',
  description  text not null default '',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint trips_dates_valid check (end_date >= start_date)
);

create index trips_status_idx on trips (status);

-- ---------------------------------------------------------------------------
-- leads — a traveller enquiry. trip_id is set null (not cascade) so deleting
-- a trip never deletes the human who enquired about it.
-- ---------------------------------------------------------------------------
create table leads (
  id               uuid primary key default gen_random_uuid(),
  name             text not null,
  phone            text not null,
  email            text not null,
  trip_id          uuid references trips (id) on delete set null,
  group_type       group_type not null,
  preferred_month  text not null,
  hopes            text not null default '',  -- "what are you hoping this trip feels like"
  status           lead_status not null default 'new',
  owner_id         uuid references profiles (id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index leads_status_idx on leads (status);
create index leads_trip_idx on leads (trip_id);
create index leads_owner_idx on leads (owner_id);

-- ---------------------------------------------------------------------------
-- touchpoints — the call log. "Our team lives and dies by this."
-- ---------------------------------------------------------------------------
create table touchpoints (
  id           uuid primary key default gen_random_uuid(),
  lead_id      uuid not null references leads (id) on delete cascade,
  author_id    uuid references profiles (id) on delete set null,
  note         text not null,
  next_action  text not null default '',
  created_at   timestamptz not null default now()
);

create index touchpoints_lead_idx on touchpoints (lead_id, created_at desc);

-- ---------------------------------------------------------------------------
-- lead_activity — an automatic, append-only timeline (stretch goal).
-- Written by the app whenever a lead is created, moved, reassigned, or noted.
-- ---------------------------------------------------------------------------
create table lead_activity (
  id          uuid primary key default gen_random_uuid(),
  lead_id     uuid not null references leads (id) on delete cascade,
  actor_id    uuid references profiles (id) on delete set null,
  kind        text not null,  -- created | status_changed | owner_changed | note_added
  detail      text not null default '',
  created_at  timestamptz not null default now()
);

create index lead_activity_lead_idx on lead_activity (lead_id, created_at desc);

-- ---------------------------------------------------------------------------
-- updated_at maintenance
-- ---------------------------------------------------------------------------
create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger trips_set_updated_at
  before update on trips
  for each row execute function set_updated_at();

create trigger leads_set_updated_at
  before update on leads
  for each row execute function set_updated_at();

-- ---------------------------------------------------------------------------
-- Auto-create a profile row whenever a team member signs up.
-- ---------------------------------------------------------------------------
create or replace function handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    new.email
  )
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- ===========================================================================
-- Row Level Security
-- ---------------------------------------------------------------------------
-- The shape we want:
--   * The public (anon) can read OPEN trips only, and nothing else.
--   * Public enquiry submissions are inserted by the server using the
--     service-role key, which bypasses RLS — so we never open the leads
--     table to anonymous reads or writes.
--   * Any logged-in team member can run the CRM (read + write everything).
-- ===========================================================================
alter table profiles      enable row level security;
alter table trips         enable row level security;
alter table leads         enable row level security;
alter table touchpoints   enable row level security;
alter table lead_activity enable row level security;

-- trips: the public can see open trips; the team can see and manage all.
create policy "Public can read open trips"
  on trips for select
  to anon, authenticated
  using (status = 'open' or auth.role() = 'authenticated');

create policy "Team can write trips"
  on trips for all
  to authenticated
  using (true) with check (true);

-- profiles: any team member can read the roster (to assign owners).
create policy "Team can read profiles"
  on profiles for select
  to authenticated
  using (true);

create policy "A member can update own profile"
  on profiles for update
  to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- leads / touchpoints / lead_activity: the whole team works the board together.
-- (See README "Decisions" for why we chose team-wide visibility over
-- owner-scoped reads, and how to switch to owner-scoped RLS if needed.)
create policy "Team can use leads"
  on leads for all
  to authenticated
  using (true) with check (true);

create policy "Team can use touchpoints"
  on touchpoints for all
  to authenticated
  using (true) with check (true);

create policy "Team can use activity"
  on lead_activity for all
  to authenticated
  using (true) with check (true);
