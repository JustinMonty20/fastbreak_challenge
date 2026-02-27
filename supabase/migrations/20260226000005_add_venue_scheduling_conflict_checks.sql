-- =============================================================================
-- Migration: add venue scheduling conflict checks to event write RPCs
-- Date: 2026-02-26
-- =============================================================================
--
-- Business error codes used by app/actions/events.ts
--   P2001: Event not found or not owned
--   P2002: Venue not found
--   P2003: Existing venue immutable edit attempted
--   P2004: Duplicate venue submitted on same event
--   P2005: Venue scheduling conflict

create or replace function public.assert_venue_is_available(
  p_venue_id       uuid,
  p_start_date     timestamptz,
  p_end_date       timestamptz,
  p_ignore_event_id uuid default null
)
returns void
language plpgsql
as $$
begin
  if exists (
    select 1
    from public.event_venues
    join public.events on events.id = event_venues.event_id
    where event_venues.venue_id = p_venue_id
      and (p_ignore_event_id is null or events.id <> p_ignore_event_id)
      and p_start_date < events.end_date
      and p_end_date > events.start_date
  ) then
    raise exception 'Venue is already booked for the selected time.' using errcode = 'P2005';
  end if;
end;
$$;

grant execute on function public.assert_venue_is_available(uuid, timestamptz, timestamptz, uuid) to authenticated;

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
  v_event        public.events;
  v_venue        public.venues;
  v_venues       jsonb := '[]'::jsonb;
  v_item         jsonb;
  v_incoming_ids uuid[] := '{}';
begin
  insert into public.events (name, start_date, end_date, sport_type, description, created_by)
  values (p_name, p_start_date, p_end_date, p_sport_type, p_description, auth.uid())
  returning * into v_event;

  for v_item in select value from jsonb_array_elements(p_venues)
  loop
    v_venue := public.resolve_venue_identity(
      v_item->>'name',
      v_item->>'street_address',
      v_item->>'city',
      v_item->>'state',
      v_item->>'postal_code'
    );

    if (v_venue.id = any(v_incoming_ids)) then
      raise exception 'Duplicate venue is not allowed on the same event'
        using errcode = 'P2004';
    end if;

    v_incoming_ids := array_append(v_incoming_ids, v_venue.id);

    perform public.assert_venue_is_available(v_venue.id, p_start_date, p_end_date, null);

    insert into public.event_venues (event_id, venue_id)
    values (v_event.id, v_venue.id);

    v_venues := v_venues || jsonb_build_array(jsonb_build_object(
      'id',             v_venue.id,
      'name',           v_venue.name,
      'street_address', v_venue.street_address,
      'city',           v_venue.city,
      'state',          v_venue.state,
      'postal_code',    v_venue.postal_code,
      'created_at',     v_venue.created_at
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
    raise exception 'Event not found or not owned by caller' using errcode = 'P2001';
  end if;

  select array_agg(venue_id) into v_current_ids
  from public.event_venues
  where event_id = p_id;

  v_current_ids := coalesce(v_current_ids, '{}');

  for v_item in select value from jsonb_array_elements(p_venues)
  loop
    if nullif(v_item->>'id', '') is not null then
      select * into v_venue
      from public.venues
      where id = (v_item->>'id')::uuid;

      if not found then
        raise exception 'Venue not found: %', v_item->>'id' using errcode = 'P2002';
      end if;

      if public.normalize_venue_text(v_venue.name) <> public.normalize_venue_text(v_item->>'name')
         or public.normalize_venue_text(v_venue.street_address) <> public.normalize_venue_text(v_item->>'street_address')
         or public.normalize_venue_text(v_venue.city) <> public.normalize_venue_text(v_item->>'city')
         or public.normalize_venue_state(v_venue.state) <> public.normalize_venue_state(v_item->>'state')
         or public.normalize_venue_postal_code(v_venue.postal_code) <> public.normalize_venue_postal_code(v_item->>'postal_code') then
        raise exception 'Existing venues cannot be edited. Remove the venue and add a new one.'
          using errcode = 'P2003';
      end if;
    else
      v_venue := public.resolve_venue_identity(
        v_item->>'name',
        v_item->>'street_address',
        v_item->>'city',
        v_item->>'state',
        v_item->>'postal_code'
      );
    end if;

    if (v_venue.id = any(v_incoming_ids)) then
      raise exception 'Duplicate venue is not allowed on the same event'
        using errcode = 'P2004';
    end if;

    v_incoming_ids := array_append(v_incoming_ids, v_venue.id);

    perform public.assert_venue_is_available(v_venue.id, p_start_date, p_end_date, p_id);

    if not (v_venue.id = any(v_current_ids)) then
      insert into public.event_venues (event_id, venue_id)
      values (p_id, v_venue.id);
    end if;

    v_venues := v_venues || jsonb_build_array(jsonb_build_object(
      'id',             v_venue.id,
      'name',           v_venue.name,
      'street_address', v_venue.street_address,
      'city',           v_venue.city,
      'state',          v_venue.state,
      'postal_code',    v_venue.postal_code,
      'created_at',     v_venue.created_at
    ));
  end loop;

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
