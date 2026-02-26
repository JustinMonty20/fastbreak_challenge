-- =============================================================================
-- Migration: RPC functions for atomic event + venue writes
-- Date: 2026-02-26
--
-- Both functions run as SECURITY INVOKER (default) so all existing RLS
-- policies still apply. Postgres wraps every function call in an implicit
-- transaction — any failure rolls back the entire operation.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- RPC: create_event_with_venues
--
-- Atomically inserts an event, its venues, and the event_venues join rows.
-- p_venues: jsonb array of {name, address} objects.
-- ---------------------------------------------------------------------------
create or replace function public.create_event_with_venues(
  p_name        text,
  p_start_date  timestamptz,
  p_end_date    timestamptz,
  p_sport_type  text,
  p_description text,
  p_venues      jsonb
)
returns jsonb
language plpgsql
as $$
declare
  v_event  public.events;
  v_venue  public.venues;
  v_venues jsonb := '[]'::jsonb;
  v_item   jsonb;
begin
  insert into public.events (name, start_date, end_date, sport_type, description, created_by)
  values (p_name, p_start_date, p_end_date, p_sport_type, p_description, auth.uid())
  returning * into v_event;

  for v_item in select value from jsonb_array_elements(p_venues)
  loop
    insert into public.venues (name, address)
    values (v_item->>'name', v_item->>'address')
    returning * into v_venue;

    insert into public.event_venues (event_id, venue_id)
    values (v_event.id, v_venue.id);

    v_venues := v_venues || jsonb_build_array(jsonb_build_object(
      'id',         v_venue.id,
      'name',       v_venue.name,
      'address',    v_venue.address,
      'created_at', v_venue.created_at
    ));
  end loop;

  return jsonb_build_object(
    'id',          v_event.id,
    'name',        v_event.name,
    'start_date',  v_event.start_date,
    'end_date',    v_event.end_date,
    'sport_type',  v_event.sport_type,
    'description', v_event.description,
    'created_by',  v_event.created_by,
    'created_at',  v_event.created_at,
    'updated_at',  v_event.updated_at,
    'venues',      v_venues
  );
end;
$$;

grant execute on function public.create_event_with_venues(text, timestamptz, timestamptz, text, text, jsonb) to authenticated;

-- ---------------------------------------------------------------------------
-- RPC: update_event_with_venues
--
-- Atomically updates an event and reconciles its venue list:
--   - Venues with an id    → updated in-place
--   - Venues without an id → inserted as new and linked to the event
--   - Venues removed from p_venues → unlinked (venue record is NOT deleted)
--
-- Raises an exception (rolling back) if the event is not found or not owned
-- by the caller (enforced by RLS policy events_update_own).
--
-- p_venues: jsonb array of {id?, name, address} objects.
-- ---------------------------------------------------------------------------
create or replace function public.update_event_with_venues(
  p_id          uuid,
  p_name        text,
  p_start_date  timestamptz,
  p_end_date    timestamptz,
  p_sport_type  text,
  p_description text,
  p_venues      jsonb
)
returns jsonb
language plpgsql
as $$
declare
  v_event        public.events;
  v_venue        public.venues;
  v_venues       jsonb  := '[]'::jsonb;
  v_item         jsonb;
  v_current_ids  uuid[];
  v_incoming_ids uuid[] := '{}';
  v_vid          uuid;
begin
  -- RLS policy events_update_own filters rows not owned by the caller
  update public.events
  set
    name        = p_name,
    start_date  = p_start_date,
    end_date    = p_end_date,
    sport_type  = p_sport_type,
    description = p_description
  where id = p_id
  returning * into v_event;

  if not found then
    raise exception 'Event not found or not owned by caller' using errcode = 'P0002';
  end if;

  -- Snapshot current venue links before any mutations
  select array_agg(venue_id) into v_current_ids
  from public.event_venues
  where event_id = p_id;

  v_current_ids := coalesce(v_current_ids, '{}');

  for v_item in select value from jsonb_array_elements(p_venues)
  loop
    if (v_item->>'id') is not null then
      -- Existing venue — update in-place
      update public.venues
      set name = v_item->>'name', address = v_item->>'address'
      where id = (v_item->>'id')::uuid
      returning * into v_venue;

      if not found then
        raise exception 'Venue not found: %', v_item->>'id' using errcode = 'P0002';
      end if;

      v_incoming_ids := array_append(v_incoming_ids, (v_item->>'id')::uuid);
    else
      -- New venue — insert + link
      insert into public.venues (name, address)
      values (v_item->>'name', v_item->>'address')
      returning * into v_venue;

      insert into public.event_venues (event_id, venue_id)
      values (p_id, v_venue.id);

      v_incoming_ids := array_append(v_incoming_ids, v_venue.id);
    end if;

    v_venues := v_venues || jsonb_build_array(jsonb_build_object(
      'id',         v_venue.id,
      'name',       v_venue.name,
      'address',    v_venue.address,
      'created_at', v_venue.created_at
    ));
  end loop;

  -- Unlink venues removed from the form (venue records are preserved)
  foreach v_vid in array v_current_ids
  loop
    if not (v_vid = any(v_incoming_ids)) then
      delete from public.event_venues
      where event_id = p_id and venue_id = v_vid;
    end if;
  end loop;

  return jsonb_build_object(
    'id',          v_event.id,
    'name',        v_event.name,
    'start_date',  v_event.start_date,
    'end_date',    v_event.end_date,
    'sport_type',  v_event.sport_type,
    'description', v_event.description,
    'created_by',  v_event.created_by,
    'created_at',  v_event.created_at,
    'updated_at',  v_event.updated_at,
    'venues',      v_venues
  );
end;
$$;

grant execute on function public.update_event_with_venues(uuid, text, timestamptz, timestamptz, text, text, jsonb) to authenticated;
