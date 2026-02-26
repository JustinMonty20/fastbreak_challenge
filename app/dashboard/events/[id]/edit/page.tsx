import { notFound } from 'next/navigation'
import { EditEventPageClient } from '@/components/dashboard/edit-event-page'
import { MOCK_EVENTS } from '@/lib/events'

export default async function EditEventPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const event = MOCK_EVENTS.find((e) => e.id === id)

  if (!event) notFound()

  return <EditEventPageClient event={event} />
}
