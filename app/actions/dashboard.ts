'use server'

import { createClient } from '@/utils/supabase/server'
import { withActionHandler } from '@/lib/actions/helpers'
import type { ActionResult } from '@/lib/actions/helpers'
import { mapEventRowsToEventsWithVenues } from '@/lib/event-mappers'
import { EVENT_FILTER_ALL_SPORTS } from '@/lib/schemas/event-filters'
import type { EventWithVenues, EventWithVenuesRow } from '@/lib/types/index'

export interface DashboardQueryInput {
  q: string
  sportType: string
}

export interface DashboardData {
  events: EventWithVenues[]
  sportTypeOptions: string[]
  currentUserId: string
  fetchError: string | null
}

export async function getDashboardData(
  { q, sportType }: DashboardQueryInput
): Promise<ActionResult<DashboardData>> {
  return withActionHandler(async () => {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    let eventsQuery = supabase
      .from('events')
      .select('*, event_venues(venues(*))')
      .order('start_date', { ascending: true })

    if (q) {
      eventsQuery = eventsQuery.ilike('name', `%${q}%`)
    }
    if (sportType && sportType !== EVENT_FILTER_ALL_SPORTS) {
      eventsQuery = eventsQuery.eq('sport_type', sportType)
    }

    const [eventsResponse, sportTypesResponse] = await Promise.all([
      eventsQuery,
      supabase.from('events').select('sport_type').order('sport_type', { ascending: true }),
    ])

    const eventRows = (eventsResponse.data ?? []) as EventWithVenuesRow[]
    const sportTypeRows = (sportTypesResponse.data ?? []) as Array<{ sport_type: string }>

    const events = mapEventRowsToEventsWithVenues(eventRows)
    const sportTypeOptions = Array.from(
      new Set(
        sportTypeRows
          .map((row) => row.sport_type.trim())
          .filter((value) => value.length > 0)
      )
    ).sort((a, b) => a.localeCompare(b))

    if (
      sportType &&
      sportType !== EVENT_FILTER_ALL_SPORTS &&
      !sportTypeOptions.includes(sportType)
    ) {
      sportTypeOptions.unshift(sportType)
    }

    const errors: string[] = []
    if (eventsResponse.error) {
      errors.push(`Failed to load events: ${eventsResponse.error.message}`)
    }
    if (sportTypesResponse.error) {
      errors.push(`Failed to load sport filters: ${sportTypesResponse.error.message}`)
    }

    return {
      events,
      sportTypeOptions,
      currentUserId: user?.id ?? '',
      fetchError: errors.length > 0 ? errors.join(' ') : null,
    }
  })
}
