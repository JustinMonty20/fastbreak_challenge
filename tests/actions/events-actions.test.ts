import { beforeEach, describe, expect, it, vi } from 'vitest'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/utils/supabase/server'
import { createEvent, deleteEvent, updateEvent } from '@/app/actions/events'
import type { EventFormValues } from '@/lib/schemas/event'
import type { EventWithVenues } from '@/lib/types/index'
import { createSupabaseError } from '@/tests/support/supabase-mocks'

vi.mock('next/cache', () => ({
  revalidatePath: vi.fn(),
}))

vi.mock('@/utils/supabase/server', () => ({
  createClient: vi.fn(),
}))

interface MockUser {
  id: string
}

interface SupabaseSetupOptions {
  user?: MockUser | null
  rpcResponse?: { data: EventWithVenues | null; error: ReturnType<typeof createSupabaseError> | null }
  deleteError?: ReturnType<typeof createSupabaseError> | null
}

function createMockEvent(): EventWithVenues {
  return {
    id: 'event-1',
    name: 'Spring Showdown',
    start_date: '2026-03-01T09:30:00Z',
    end_date: '2026-03-02T11:15:00Z',
    sport_type: 'Basketball',
    description: 'Regional tournament',
    created_by: 'user-1',
    created_at: '2026-02-01T00:00:00Z',
    updated_at: '2026-02-01T00:00:00Z',
    venues: [
      {
        id: 'venue-1',
        name: 'Main Arena',
        street_address: '123 Main St',
        city: 'New York',
        state: 'NY',
        postal_code: '11201',
        created_at: '2026-02-01T00:00:00Z',
      },
    ],
  }
}

function createValidValues(): EventFormValues {
  return {
    name: 'Spring Showdown',
    start_date: '2026-03-01T09:30:00Z',
    end_date: '2026-03-02T11:15:00Z',
    sport_type: 'basketball',
    description: 'Regional tournament',
    venues: [
      {
        name: 'Main Arena',
        street_address: '123 Main St',
        city: 'New York',
        state: 'ny',
        postal_code: '11201',
      },
    ],
  }
}

function setupSupabase(options: SupabaseSetupOptions = {}) {
  const getUser = vi.fn().mockResolvedValue({
    data: {
      user: options.user === undefined ? ({ id: 'user-1' } as MockUser) : options.user,
    },
  })
  const rpc = vi
    .fn()
    .mockResolvedValue(options.rpcResponse ?? { data: createMockEvent(), error: null })
  const eq = vi.fn().mockResolvedValue({ error: options.deleteError ?? null })
  const deleteFn = vi.fn(() => ({ eq }))
  const from = vi.fn(() => ({ delete: deleteFn }))

  const client = {
    auth: { getUser },
    rpc,
    from,
  }

  vi.mocked(createClient).mockResolvedValue(client as never)
  return { getUser, rpc, from, deleteFn, eq }
}

describe('event actions', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('createEvent', () => {
    it('returns a validation error before touching the database', async () => {
      const result = await createEvent({ ...createValidValues(), name: '' })

      expect(result).toEqual({
        success: false,
        error: 'Event name is required',
        status: 400,
      })
      expect(createClient).not.toHaveBeenCalled()
      expect(revalidatePath).not.toHaveBeenCalled()
    })

    it('returns a validation error when duplicate venues are submitted', async () => {
      const values = createValidValues()
      values.venues.push({
        name: 'Main Arena',
        street_address: '123 Main St',
        city: 'New York',
        state: 'NY',
        postal_code: '11201',
      })

      const result = await createEvent(values)

      expect(result).toEqual({
        success: false,
        error: 'Duplicate venue is not allowed on the same event',
        status: 400,
      })
      expect(createClient).not.toHaveBeenCalled()
      expect(revalidatePath).not.toHaveBeenCalled()
    })

    it('returns 401 for unauthenticated users', async () => {
      const { rpc } = setupSupabase({ user: null })

      const result = await createEvent(createValidValues())

      expect(result).toEqual({
        success: false,
        error: 'Not authenticated',
        status: 401,
      })
      expect(rpc).not.toHaveBeenCalled()
      expect(revalidatePath).not.toHaveBeenCalled()
    })

    it('returns a 500 result when the create RPC fails', async () => {
      setupSupabase({
        rpcResponse: {
          data: null,
          error: createSupabaseError('create failed'),
        },
      })

      const result = await createEvent(createValidValues())

      expect(result).toEqual({
        success: false,
        error: 'create failed',
        status: 500,
      })
      expect(revalidatePath).not.toHaveBeenCalled()
    })

    it('returns 409 for venue scheduling conflicts on create', async () => {
      setupSupabase({
        rpcResponse: {
          data: null,
          error: createSupabaseError('Venue is already booked for the selected time.', 'P2005'),
        },
      })

      const result = await createEvent(createValidValues())

      expect(result).toEqual({
        success: false,
        error: 'Venue is already booked for the selected time.',
        status: 409,
      })
      expect(revalidatePath).not.toHaveBeenCalled()
    })

    it('returns 409 when creating a duplicate event', async () => {
      setupSupabase({
        rpcResponse: {
          data: null,
          error: createSupabaseError('duplicate event', '23505'),
        },
      })

      const result = await createEvent(createValidValues())

      expect(result).toEqual({
        success: false,
        error: 'An event with the same name and schedule already exists.',
        status: 409,
      })
      expect(revalidatePath).not.toHaveBeenCalled()
    })

    it('creates an event and revalidates dashboard data', async () => {
      const { rpc } = setupSupabase()

      const result = await createEvent(createValidValues())

      expect(result.success).toBe(true)
      expect(rpc).toHaveBeenCalledWith(
        'create_event_with_venues',
        expect.objectContaining({
          p_name: 'Spring Showdown',
          p_start_date: '2026-03-01T09:30:00.000Z',
          p_end_date: '2026-03-02T11:15:00.000Z',
          p_sport_type: 'Basketball',
          p_venues: [
            {
              name: 'Main Arena',
              street_address: '123 Main St',
              city: 'New York',
              state: 'NY',
              postal_code: '11201',
            },
          ],
        })
      )
      expect(revalidatePath).toHaveBeenCalledWith('/dashboard')
    })
  })

  describe('updateEvent', () => {
    it('maps not-found database errors to 404', async () => {
      setupSupabase({
        rpcResponse: {
          data: null,
          error: createSupabaseError('missing event', 'P2001'),
        },
      })

      const result = await updateEvent('missing-id', createValidValues())

      expect(result).toEqual({
        success: false,
        error: 'Event not found',
        status: 404,
      })
      expect(revalidatePath).not.toHaveBeenCalled()
    })

    it('maps missing-venue database errors to a venue-specific 404', async () => {
      setupSupabase({
        rpcResponse: {
          data: null,
          error: createSupabaseError('Venue not found: venue-123', 'P2002'),
        },
      })

      const result = await updateEvent('event-1', createValidValues())

      expect(result).toEqual({
        success: false,
        error: 'Venue not found. Refresh and try again.',
        status: 404,
      })
      expect(revalidatePath).not.toHaveBeenCalled()
    })

    it('returns 401 for unauthenticated users', async () => {
      const { rpc } = setupSupabase({ user: null })

      const result = await updateEvent('event-1', createValidValues())

      expect(result).toEqual({
        success: false,
        error: 'Not authenticated',
        status: 401,
      })
      expect(rpc).not.toHaveBeenCalled()
      expect(revalidatePath).not.toHaveBeenCalled()
    })

    it('returns 400 for immutable venue edit attempts', async () => {
      setupSupabase({
        rpcResponse: {
          data: null,
          error: createSupabaseError(
            'Existing venues cannot be edited. Remove the venue and add a new one.',
            'P2003'
          ),
        },
      })

      const result = await updateEvent('event-1', createValidValues())

      expect(result).toEqual({
        success: false,
        error: 'Existing venues cannot be edited. Remove the venue and add a new one.',
        status: 400,
      })
      expect(revalidatePath).not.toHaveBeenCalled()
    })

    it('returns 409 for venue scheduling conflicts on update', async () => {
      setupSupabase({
        rpcResponse: {
          data: null,
          error: createSupabaseError('Venue is already booked for the selected time.', 'P2005'),
        },
      })

      const result = await updateEvent('event-1', createValidValues())

      expect(result).toEqual({
        success: false,
        error: 'Venue is already booked for the selected time.',
        status: 409,
      })
      expect(revalidatePath).not.toHaveBeenCalled()
    })

    it('updates an event and revalidates dashboard and edit pages', async () => {
      const { rpc } = setupSupabase()

      const result = await updateEvent('event-1', createValidValues())

      expect(result.success).toBe(true)
      expect(rpc).toHaveBeenCalledWith(
        'update_event_with_venues',
        expect.objectContaining({
          p_id: 'event-1',
          p_start_date: '2026-03-01T09:30:00.000Z',
          p_end_date: '2026-03-02T11:15:00.000Z',
          p_venues: [
            {
              name: 'Main Arena',
              street_address: '123 Main St',
              city: 'New York',
              state: 'NY',
              postal_code: '11201',
            },
          ],
        })
      )
      expect(revalidatePath).toHaveBeenCalledWith('/dashboard')
      expect(revalidatePath).toHaveBeenCalledWith('/dashboard/events/event-1/edit')
    })
  })

  describe('deleteEvent', () => {
    it('returns 401 for unauthenticated users', async () => {
      const { from } = setupSupabase({ user: null })

      const result = await deleteEvent('event-1')

      expect(result).toEqual({
        success: false,
        error: 'Not authenticated',
        status: 401,
      })
      expect(from).not.toHaveBeenCalled()
      expect(revalidatePath).not.toHaveBeenCalled()
    })

    it('returns 500 when delete fails', async () => {
      setupSupabase({
        deleteError: createSupabaseError('delete failed'),
      })

      const result = await deleteEvent('event-1')

      expect(result).toEqual({
        success: false,
        error: 'delete failed',
        status: 500,
      })
      expect(revalidatePath).not.toHaveBeenCalled()
    })

    it('deletes an event and revalidates dashboard', async () => {
      const { from, deleteFn, eq } = setupSupabase()

      const result = await deleteEvent('event-1')

      expect(result).toEqual({
        success: true,
        data: { id: 'event-1' },
      })
      expect(from).toHaveBeenCalledWith('events')
      expect(deleteFn).toHaveBeenCalledTimes(1)
      expect(eq).toHaveBeenCalledWith('id', 'event-1')
      expect(revalidatePath).toHaveBeenCalledWith('/dashboard')
    })
  })
})
