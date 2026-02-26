'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/utils/supabase/server'
import { eventFormSchema, type EventFormValues } from '@/lib/schemas/event'
import { ActionError, withActionHandler } from '@/lib/actions/helpers'
import type { ActionResult } from '@/lib/actions/helpers'
import type { EventWithVenues } from '@/lib/types/index'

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
      p_start_date:  `${parsed.data.start_date}T00:00:00Z`,
      p_end_date:    `${parsed.data.end_date}T00:00:00Z`,
      p_sport_type:  parsed.data.sport_type,
      p_description: parsed.data.description ?? null,
      p_venues:      parsed.data.venues.map(v => ({ name: v.name, address: v.address })),
    })

    if (error) throw new ActionError(error.message, 500)

    revalidatePath('/dashboard')
    return data as EventWithVenues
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
      p_start_date:  `${parsed.data.start_date}T00:00:00Z`,
      p_end_date:    `${parsed.data.end_date}T00:00:00Z`,
      p_sport_type:  parsed.data.sport_type,
      p_description: parsed.data.description ?? null,
      p_venues:      parsed.data.venues.map(v => ({
        ...(v.id ? { id: v.id } : {}),
        name:    v.name,
        address: v.address,
      })),
    })

    if (error) {
      if (error.code === 'P0002') throw new ActionError('Event not found', 404)
      throw new ActionError(error.message, 500)
    }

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
