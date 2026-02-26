import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createClient } from '@/utils/supabase/server'
import { getDashboardData } from '@/app/actions/dashboard'
import { EVENT_FILTER_ALL_SPORTS } from '@/lib/schemas/event-filters'
import type { EventWithVenuesRow } from '@/lib/types/index'
import {
  createSupabaseError,
  createThenableQuery,
  type SupabaseResponse,
  type ThenableQuery,
} from '@/tests/support/supabase-mocks'

vi.mock('@/utils/supabase/server', () => ({
  createClient: vi.fn(),
}))

interface DashboardSupabaseSetup {
  userId?: string
  eventsResponse?: SupabaseResponse<EventWithVenuesRow[]>
  sportTypesResponse?: SupabaseResponse<Array<{ sport_type: string }>>
}

interface DashboardSupabaseMocks {
  eventsQuery: ThenableQuery<EventWithVenuesRow[]>
  sportTypesQuery: ThenableQuery<Array<{ sport_type: string }>>
}

function createEventRows(): EventWithVenuesRow[] {
  return [
    {
      id: 'event-1',
      name: 'Spring Showdown',
      start_date: '2026-03-01T00:00:00Z',
      end_date: '2026-03-02T00:00:00Z',
      sport_type: 'Basketball',
      description: 'Regional tournament',
      created_by: 'user-1',
      created_at: '2026-02-01T00:00:00Z',
      updated_at: '2026-02-01T00:00:00Z',
      event_venues: [
        {
          venues: {
            id: 'venue-1',
            name: 'Main Arena',
            street_address: '123 Main St',
            city: 'New York',
            state: 'NY',
            postal_code: '11201',
            created_at: '2026-02-01T00:00:00Z',
          },
        },
      ],
    },
  ]
}

function setupDashboardSupabase({
  userId = 'user-1',
  eventsResponse,
  sportTypesResponse,
}: DashboardSupabaseSetup = {}): DashboardSupabaseMocks {
  const eventsQuery = createThenableQuery(
    eventsResponse ?? { data: createEventRows(), error: null }
  )
  const sportTypesQuery = createThenableQuery(
    sportTypesResponse ?? {
      data: [{ sport_type: 'Soccer' }, { sport_type: 'Basketball' }, { sport_type: 'Soccer' }],
      error: null,
    }
  )

  const select = vi.fn((columns: string) => {
    if (columns === '*, event_venues(venues(*))') {
      return eventsQuery
    }
    if (columns === 'sport_type') {
      return sportTypesQuery
    }
    throw new Error(`Unexpected select columns: ${columns}`)
  })
  const from = vi.fn(() => ({ select }))
  const getUser = vi.fn().mockResolvedValue({ data: { user: { id: userId } } })

  const client = {
    auth: { getUser },
    from,
  }
  vi.mocked(createClient).mockResolvedValue(client as never)

  return { eventsQuery, sportTypesQuery }
}

describe('getDashboardData', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns mapped dashboard data and sorted unique sport filters', async () => {
    setupDashboardSupabase()

    const result = await getDashboardData({
      q: '',
      sportType: EVENT_FILTER_ALL_SPORTS,
    })

    expect(result.success).toBe(true)
    if (!result.success) return

    expect(result.data.currentUserId).toBe('user-1')
    expect(result.data.events).toHaveLength(1)
    expect(result.data.events[0]?.venues).toEqual([
      {
        id: 'venue-1',
        name: 'Main Arena',
        street_address: '123 Main St',
        city: 'New York',
        state: 'NY',
        postal_code: '11201',
        created_at: '2026-02-01T00:00:00Z',
      },
    ])
    expect(result.data.sportTypeOptions).toEqual(['Basketball', 'Soccer'])
    expect(result.data.fetchError).toBeNull()
  })

  it('applies name search via ilike', async () => {
    const { eventsQuery } = setupDashboardSupabase()

    await getDashboardData({
      q: 'spring',
      sportType: EVENT_FILTER_ALL_SPORTS,
    })

    expect(eventsQuery.ilike).toHaveBeenCalledWith('name', '%spring%')
    expect(eventsQuery.eq).not.toHaveBeenCalled()
  })

  it('applies sport filter via eq when sport type is not all', async () => {
    const { eventsQuery } = setupDashboardSupabase()

    await getDashboardData({
      q: '',
      sportType: 'Basketball',
    })

    expect(eventsQuery.eq).toHaveBeenCalledWith('sport_type', 'Basketball')
    expect(eventsQuery.ilike).not.toHaveBeenCalled()
  })

  it('applies both filters and preserves selected sport option when missing', async () => {
    const { eventsQuery } = setupDashboardSupabase({
      sportTypesResponse: {
        data: [{ sport_type: 'Soccer' }],
        error: null,
      },
    })

    const result = await getDashboardData({
      q: 'spring',
      sportType: 'Rugby',
    })

    expect(eventsQuery.ilike).toHaveBeenCalledWith('name', '%spring%')
    expect(eventsQuery.eq).toHaveBeenCalledWith('sport_type', 'Rugby')
    expect(result.success).toBe(true)
    if (!result.success) return
    expect(result.data.sportTypeOptions).toEqual(['Rugby', 'Soccer'])
  })

  it('aggregates events and sport filter fetch errors', async () => {
    setupDashboardSupabase({
      eventsResponse: {
        data: null,
        error: createSupabaseError('events unavailable'),
      },
      sportTypesResponse: {
        data: null,
        error: createSupabaseError('filters unavailable'),
      },
    })

    const result = await getDashboardData({
      q: '',
      sportType: EVENT_FILTER_ALL_SPORTS,
    })

    expect(result.success).toBe(true)
    if (!result.success) return
    expect(result.data.events).toEqual([])
    expect(result.data.fetchError).toBe(
      'Failed to load events: events unavailable Failed to load sport filters: filters unavailable'
    )
  })
})
