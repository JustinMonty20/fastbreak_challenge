// Shared domain types — all imports must come from this file (AGENTS.md)

export interface Venue {
  id: string
  name: string
  street_address: string
  city: string
  state: string
  postal_code: string
  created_at: string // ISO 8601 timestamptz
}

export interface Event {
  id: string
  name: string
  start_date: string    // ISO 8601 timestamptz
  end_date: string      // ISO 8601 timestamptz
  sport_type: string    // open text — no union constraint
  description: string | null
  created_by: string    // UUID → profiles(user_id) → auth.uid()
  created_at: string    // ISO 8601 timestamptz
  updated_at: string    // ISO 8601 timestamptz
}

export interface EventVenue {
  event_id: string
  venue_id: string
  created_at: string // ISO 8601 timestamptz
}

/** Event with its resolved venues — returned after a DB join */
export interface EventWithVenues extends Event {
  venues: Venue[]
}

/** Raw row shape from `events` query with joined venues relation */
export interface EventWithVenuesRow extends Event {
  event_venues?: Array<{ venues: Venue | null }> | null
}

/** Form payload for create/update — omits all server-generated fields */
export type EventPayload = Omit<Event, 'id' | 'created_at' | 'updated_at' | 'created_by'>

/** Form payload for venue creation */
export type VenuePayload = Pick<Venue, 'name' | 'street_address' | 'city' | 'state' | 'postal_code'>

/** UI suggestion list — not a type constraint; sport_type is open text */
export const SPORT_TYPES: string[] = [
  'Basketball',
  'Football',
  'Soccer',
  'Baseball',
  'Hockey',
  'Other',
]
