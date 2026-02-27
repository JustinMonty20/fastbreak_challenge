-- =============================================================================
-- Migration: enforce duplicate-event prevention per owner + schedule
-- Date: 2026-02-26
-- =============================================================================

create or replace function public.normalize_event_name(value text)
returns text
language sql
immutable
as $$
  select lower(regexp_replace(btrim(value), '\s+', ' ', 'g'));
$$;

-- Prevent duplicate events for the same owner at the same schedule.
create unique index if not exists events_creator_name_schedule_unique
on public.events (
  created_by,
  public.normalize_event_name(name),
  start_date,
  end_date
);
