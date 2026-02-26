import type { EventWithVenues, EventWithVenuesRow, Venue } from '@/lib/types/index'

export function mapEventRowToEventWithVenues(row: EventWithVenuesRow): EventWithVenues {
  const venues: Venue[] = (row.event_venues ?? [])
    .map((eventVenue) => eventVenue.venues)
    .filter((venue): venue is Venue => venue !== null)

  return {
    id: row.id,
    name: row.name,
    start_date: row.start_date,
    end_date: row.end_date,
    sport_type: row.sport_type,
    description: row.description,
    created_by: row.created_by,
    created_at: row.created_at,
    updated_at: row.updated_at,
    venues,
  }
}

export function mapEventRowsToEventsWithVenues(rows: EventWithVenuesRow[]): EventWithVenues[] {
  return rows.map(mapEventRowToEventWithVenues)
}
