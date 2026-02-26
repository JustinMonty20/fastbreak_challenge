import { notFound } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import { EditEventPageClient } from '@/components/dashboard/edit-event-page'
import { mapEventRowToEventWithVenues } from '@/lib/event-mappers'
import type { EventWithVenuesRow } from '@/lib/types/index'

export default async function EventDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('events')
    .select('*, event_venues(venues(*))')
    .eq('id', id)
    .single()

  if (error || !data) notFound()
  const event = mapEventRowToEventWithVenues(data as EventWithVenuesRow)

  return <EditEventPageClient event={event} readOnly />
}
