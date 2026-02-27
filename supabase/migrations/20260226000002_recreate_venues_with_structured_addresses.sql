-- =============================================================================
-- Migration: recreate venues with structured address fields and dedupe guarantees
-- Date: 2026-02-26
-- =============================================================================

-- Clean-slate rebuild of venue tables
-- event_venues must be dropped first due to FK constraints.
drop policy if exists "venues_update_linked_event_owner" on public.venues;
drop table if exists public.event_venues;
drop table if exists public.venues;

-- ---------------------------------------------------------------------------
-- Canonicalization helpers used by dedupe index and RPC lookups
-- ---------------------------------------------------------------------------
create or replace function public.normalize_venue_text(value text)
returns text
language sql
immutable
as $$
  select lower(regexp_replace(btrim(value), '\s+', ' ', 'g'));
$$;

create or replace function public.normalize_venue_state(value text)
returns text
language sql
immutable
as $$
  select upper(btrim(value));
$$;

create or replace function public.normalize_venue_postal_code(value text)
returns text
language sql
immutable
as $$
  select upper(regexp_replace(btrim(value), '\s+', '', 'g'));
$$;

-- ---------------------------------------------------------------------------
-- Table: venues
-- ---------------------------------------------------------------------------
create table public.venues (
  id             uuid        primary key default gen_random_uuid(),
  name           text        not null check (char_length(btrim(name)) > 0),
  street_address text        not null check (char_length(btrim(street_address)) > 0),
  city         text        not null check (char_length(btrim(city)) > 0),
  state          text        not null check (state ~ '^[A-Z]{2}$'),
  postal_code    text        not null check (postal_code ~ '^[0-9]{5}(-[0-9]{4})?$'),
  created_at     timestamptz not null default now()
);

-- Hard dedupe guarantee for canonical venue identity.
create unique index venues_identity_canonical_unique
on public.venues (
  public.normalize_venue_text(name),
  public.normalize_venue_text(street_address),
  public.normalize_venue_text(city),
  public.normalize_venue_state(state),
  public.normalize_venue_postal_code(postal_code)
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
-- Table: event_venues (composite PK)
-- ---------------------------------------------------------------------------
create table public.event_venues (
  event_id   uuid        not null references public.events(id) on delete cascade,
  venue_id   uuid        not null references public.venues(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (event_id, venue_id)
);

create index idx_event_venues_venue_id on public.event_venues (venue_id);

alter table public.event_venues enable row level security;

-- RLS policies for event_venues table.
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
