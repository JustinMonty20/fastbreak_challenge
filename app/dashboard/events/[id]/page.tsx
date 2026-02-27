import { notFound } from 'next/navigation'
import { EditEventPageClient } from '@/components/dashboard/edit-event-page'
import { getEventById } from '@/app/actions/events'

export default async function EventDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const eventResult = await getEventById(id)

  if (!eventResult.success) {
    if (eventResult.status === 404) notFound()
    throw new Error(eventResult.error)
  }

  return <EditEventPageClient event={eventResult.data} readOnly />
}
