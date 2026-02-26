-- =============================================================================
-- Migration: create events, venues, and event_venues tables
-- Date: 2026-02-26
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Reusable trigger function: auto-set updated_at before any UPDATE
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Table: events
-- ---------------------------------------------------------------------------
create table if not exists public.events (
  id          uuid        primary key default gen_random_uuid(),
  name        text        not null,
  start_date  timestamptz not null,
  end_date    timestamptz not null,
  sport_type  text        not null,
  description text,
  created_by  uuid        not null references public.profiles(user_id) on delete cascade,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists idx_events_name       on public.events (name);
create index if not exists idx_events_sport_type on public.events (sport_type);
create index if not exists idx_events_created_by on public.events (created_by);

drop trigger if exists trg_events_set_updated_at on public.events;
create trigger trg_events_set_updated_at
before update on public.events
for each row execute function public.set_updated_at();

alter table public.events enable row level security;

-- RLS for anyone can view the events if they are authenticated
drop policy if exists "events_select_authenticated" on public.events;
create policy "events_select_authenticated"
on public.events for select to authenticated
using (true);

-- RLS checks that when you insert that the created_by matches the auth.uid()
drop policy if exists "events_insert_own" on public.events;
create policy "events_insert_own"
on public.events for insert to authenticated
with check (created_by = auth.uid());

-- RLS for that you can only update events that you own
drop policy if exists "events_update_own" on public.events;
create policy "events_update_own"
on public.events for update to authenticated
using (created_by = auth.uid());

-- RLS you can only delete events that you own
drop policy if exists "events_delete_own" on public.events;
create policy "events_delete_own"
on public.events for delete to authenticated
using (created_by = auth.uid());

-- ---------------------------------------------------------------------------
-- Table: venues
-- ---------------------------------------------------------------------------
create table if not exists public.venues (
  id         uuid        primary key default gen_random_uuid(),
  name       text        not null,
  address    text        not null,
  created_at timestamptz not null default now()
);

alter table public.venues enable row level security;

-- RLS policy for only authenticated users can read from venues table.
drop policy if exists "venues_select_authenticated" on public.venues;
create policy "venues_select_authenticated"
on public.venues for select to authenticated
using (true);

-- RLS policy for only authenticated users can insert into venues table.
drop policy if exists "venues_insert_authenticated" on public.venues;
create policy "venues_insert_authenticated"
on public.venues for insert to authenticated
with check (true);

-- ---------------------------------------------------------------------------
-- Table: event_venues  (composite PK — no surrogate id, no sort_order)
-- no sort order because there is no venue that is more important than the other currently.
-- ---------------------------------------------------------------------------
create table if not exists public.event_venues (
  event_id   uuid        not null references public.events(id) on delete cascade,
  venue_id   uuid        not null references public.venues(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (event_id, venue_id)
);

-- composite PK already indexes (event_id, venue_id); add reverse index
create index if not exists idx_event_venues_venue_id on public.event_venues (venue_id);

alter table public.event_venues enable row level security;

-- RLS policies for the event venues join tables. Making sure you can't the mapping unless you own the event itself.
-- event is looked up via a subquery.

drop policy if exists "event_venues_select_authenticated" on public.event_venues;
create policy "event_venues_select_authenticated"
on public.event_venues for select to authenticated
using (true);

drop policy if exists "event_venues_insert_own_event" on public.event_venues;
create policy "event_venues_insert_own_event"
on public.event_venues for insert to authenticated
with check (
  exists (
    select 1 from public.events
    where events.id = event_venues.event_id
      and events.created_by = auth.uid()
  )
);

drop policy if exists "event_venues_delete_own_event" on public.event_venues;
create policy "event_venues_delete_own_event"
on public.event_venues for delete to authenticated
using (
  exists (
    select 1 from public.events
    where events.id = event_venues.event_id
      and events.created_by = auth.uid()
  )
);

-- venues_update_linked_event_owner must come after event_venues is created
-- because the USING clause references it
drop policy if exists "venues_update_linked_event_owner" on public.venues;
create policy "venues_update_linked_event_owner"
on public.venues for update to authenticated
using (
  exists (
    select 1 from public.event_venues
    join public.events on events.id = event_venues.event_id
    where event_venues.venue_id = venues.id
      and events.created_by = auth.uid()
  )
);
