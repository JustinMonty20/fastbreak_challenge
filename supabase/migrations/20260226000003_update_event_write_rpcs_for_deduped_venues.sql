-- =============================================================================
-- Migration: update event write RPCs for deduped, immutable venues
-- Date: 2026-02-26
-- =============================================================================

-- ---------------------------------------------------------------------------
-- RPC helper: resolve_venue_identity
--
-- Returns an existing canonical venue when matched by normalized identity,
-- otherwise inserts a new canonical venue. Uses ON CONFLICT DO NOTHING to
-- safely handle races against the unique canonical identity index.
-- ---------------------------------------------------------------------------
create or replace function public.resolve_venue_identity(
  p_name           text,
  p_street_address text,
  p_city           text,
  p_state          text,
  p_postal_code    text
)
returns public.venues
language plpgsql
as $$
declare
  v_name           text := regexp_replace(btrim(p_name), '\s+', ' ', 'g');
  v_street_address text := regexp_replace(btrim(p_street_address), '\s+', ' ', 'g');
  v_city           text := regexp_replace(btrim(p_city), '\s+', ' ', 'g');
  v_state          text := public.normalize_venue_state(p_state);
  v_postal_code    text := public.normalize_venue_postal_code(p_postal_code);
  v_venue          public.venues;
begin
  select * into v_venue
  from public.venues
  where public.normalize_venue_text(name) = public.normalize_venue_text(v_name)
    and public.normalize_venue_text(street_address) = public.normalize_venue_text(v_street_address)
    and public.normalize_venue_text(city) = public.normalize_venue_text(v_city)
    and public.normalize_venue_state(state) = public.normalize_venue_state(v_state)
    and public.normalize_venue_postal_code(postal_code) = public.normalize_venue_postal_code(v_postal_code)
  limit 1;

  if found then
    return v_venue;
  end if;

  insert into public.venues (name, street_address, city, state, postal_code)
  values (v_name, v_street_address, v_city, v_state, v_postal_code)
  on conflict do nothing
  returning * into v_venue;

  if found then
    return v_venue;
  end if;

  select * into v_venue
  from public.venues
  where public.normalize_venue_text(name) = public.normalize_venue_text(v_name)
    and public.normalize_venue_text(street_address) = public.normalize_venue_text(v_street_address)
    and public.normalize_venue_text(city) = public.normalize_venue_text(v_city)
    and public.normalize_venue_state(state) = public.normalize_venue_state(v_state)
    and public.normalize_venue_postal_code(postal_code) = public.normalize_venue_postal_code(v_postal_code)
  limit 1;

  if not found then
    raise exception 'Unable to resolve venue identity' using errcode = 'P0001';
  end if;

  return v_venue;
end;
$$;

grant execute on function public.resolve_venue_identity(text, text, text, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- RPC: create_event_with_venues
--
-- Atomically inserts an event and links deduped venues.
-- p_venues: jsonb array of {name, street_address, city, state, postal_code}.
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
        using errcode = 'P0001';
    end if;

    v_incoming_ids := array_append(v_incoming_ids, v_venue.id);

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

-- ---------------------------------------------------------------------------
-- RPC: update_event_with_venues
--
-- Atomically updates an event and reconciles its venue links:
--   - Venues with an id are treated as existing identities and linked as-is
--     (no venue row mutation)
--   - Venues without an id are deduped by canonical identity and linked
--   - Venues removed from p_venues are unlinked
--   - Duplicate venues in p_venues raise an explicit error
--
-- p_venues: jsonb array of {id?, name, street_address, city, state, postal_code}.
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
        raise exception 'Venue not found: %', v_item->>'id' using errcode = 'P0002';
      end if;

      if public.normalize_venue_text(v_venue.name) <> public.normalize_venue_text(v_item->>'name')
         or public.normalize_venue_text(v_venue.street_address) <> public.normalize_venue_text(v_item->>'street_address')
         or public.normalize_venue_text(v_venue.city) <> public.normalize_venue_text(v_item->>'city')
         or public.normalize_venue_state(v_venue.state) <> public.normalize_venue_state(v_item->>'state')
         or public.normalize_venue_postal_code(v_venue.postal_code) <> public.normalize_venue_postal_code(v_item->>'postal_code') then
        raise exception 'Existing venues cannot be edited. Remove the venue and add a new one.'
          using errcode = 'P0001';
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
        using errcode = 'P0001';
    end if;

    v_incoming_ids := array_append(v_incoming_ids, v_venue.id);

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
