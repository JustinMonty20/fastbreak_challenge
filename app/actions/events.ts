'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/utils/supabase/server'
import { eventFormSchema, type EventFormValues } from '@/lib/schemas/event'
import { ActionError, withActionHandler } from '@/lib/actions/helpers'
import { mapEventRowToEventWithVenues } from '@/lib/event-mappers'
import type { ActionResult } from '@/lib/actions/helpers'
import type { EventWithVenues, EventWithVenuesRow } from '@/lib/types/index'

interface SupabaseActionError {
  code?: string
  message: string
}

function toEventWriteActionError(error: SupabaseActionError): ActionError {
  if (error.code === 'P2001') {
    return new ActionError('Event not found', 404)
  }

  if (error.code === 'P2002') {
    return new ActionError('Venue not found. Refresh and try again.', 404)
  }

  if (error.code === 'P2003') {
    return new ActionError('Existing venues cannot be edited. Remove the venue and add a new one.', 400)
  }

  if (error.code === 'P2004') {
    return new ActionError('Duplicate venue is not allowed on the same event', 400)
  }

  if (error.code === 'P2005') {
    return new ActionError('Venue is already booked for the selected time.', 409)
  }

  // Backward compatibility for older DB functions not yet migrated.
  if (error.code === 'P0002') {
    if (error.message.toLowerCase().includes('venue not found')) {
      return new ActionError('Venue not found. Refresh and try again.', 404)
    }
    return new ActionError('Event not found', 404)
  }

  if (error.code === '23505') {
    return new ActionError('An event with the same name and schedule already exists.', 409)
  }

  if (error.code === 'P0001') {
    return new ActionError(error.message, 400)
  }

  return new ActionError(error.message, 500)
}

export async function createEvent(
  values: EventFormValues
): Promise<ActionResult<EventWithVenues>> {
  return withActionHandler(async () => {
    const parsed = eventFormSchema.safeParse(values)
    if (!parsed.success) {
      throw new ActionError(parsed.error.issues[0]?.message ?? 'Validation failed', 400)
    }

    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new ActionError('Not authenticated', 401)

    const { data, error } = await supabase.rpc('create_event_with_venues', {
      p_name:        parsed.data.name,
      p_start_date:  parsed.data.start_date,
      p_end_date:    parsed.data.end_date,
      p_sport_type:  parsed.data.sport_type,
      p_description: parsed.data.description ?? null,
      p_venues:      parsed.data.venues.map((v) => ({
        name: v.name,
        street_address: v.street_address,
        city: v.city,
        state: v.state,
        postal_code: v.postal_code,
      })),
    })

    if (error) throw toEventWriteActionError(error)

    revalidatePath('/dashboard')
    return data as EventWithVenues
  })
}

export async function getEventById(
  id: string
): Promise<ActionResult<EventWithVenues>> {
  return withActionHandler(async () => {
    if (!id.trim()) {
      throw new ActionError('Event id is required', 400)
    }

    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new ActionError('Not authenticated', 401)

    const { data, error } = await supabase
      .from('events')
      .select('*, event_venues(venues(*))')
      .eq('id', id)
      .maybeSingle()

    if (error) throw new ActionError(error.message, 500)
    if (!data) throw new ActionError('Event not found', 404)

    return mapEventRowToEventWithVenues(data as EventWithVenuesRow)
  })
}

export async function updateEvent(
  id: string,
  values: EventFormValues
): Promise<ActionResult<EventWithVenues>> {
  return withActionHandler(async () => {
    const parsed = eventFormSchema.safeParse(values)
    if (!parsed.success) {
      throw new ActionError(parsed.error.issues[0]?.message ?? 'Validation failed', 400)
    }

    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new ActionError('Not authenticated', 401)

    const { data, error } = await supabase.rpc('update_event_with_venues', {
      p_id:          id,
      p_name:        parsed.data.name,
      p_start_date:  parsed.data.start_date,
      p_end_date:    parsed.data.end_date,
      p_sport_type:  parsed.data.sport_type,
      p_description: parsed.data.description ?? null,
      p_venues:      parsed.data.venues.map(v => ({
        ...(v.id ? { id: v.id } : {}),
        name: v.name,
        street_address: v.street_address,
        city: v.city,
        state: v.state,
        postal_code: v.postal_code,
      })),
    })

    if (error) throw toEventWriteActionError(error)

    revalidatePath('/dashboard')
    revalidatePath(`/dashboard/events/${id}/edit`)
    return data as EventWithVenues
  })
}

export async function deleteEvent(
  id: string
): Promise<ActionResult<{ id: string }>> {
  return withActionHandler(async () => {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new ActionError('Not authenticated', 401)

    const { error } = await supabase
      .from('events')
      .delete()
      .eq('id', id)

    if (error) throw new ActionError(error.message, 500)

    revalidatePath('/dashboard')
    return { id }
  })
}
