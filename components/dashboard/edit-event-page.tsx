'use client'

import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { EventForm } from './event-form'
import { EventEditorShell } from './event-editor-shell'
import { updateEvent } from '@/app/actions/events'
import type { EventWithVenues } from '@/lib/types/index'
import type { EventFormInputValues, EventFormValues } from '@/lib/schemas/event'

interface EditEventPageClientProps {
  event: EventWithVenues
  readOnly?: boolean
}

function toDateTimeLocalValue(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''

  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')

  return `${year}-${month}-${day}T${hours}:${minutes}`
}

function getHeaderDescription(readOnly: boolean): string {
  if (readOnly) {
    return 'Read-only view. You can review this event but cannot make changes.'
  }

  return 'Existing venues are read-only. Remove a venue or add a new one.'
}

export function EditEventPageClient({ event, readOnly = false }: EditEventPageClientProps) {
  const router = useRouter()

  const defaultValues: EventFormInputValues = {
    name: event.name,
    start_date: toDateTimeLocalValue(event.start_date),
    end_date: toDateTimeLocalValue(event.end_date),
    sport_type: event.sport_type,
    description: event.description,
    venues:
      event.venues.length > 0
        ? event.venues.map((v) => ({
            id: v.id,
            name: v.name,
            street_address: v.street_address,
            city: v.city,
            state: v.state,
            postal_code: v.postal_code,
          }))
        : [{ id: '', name: '', street_address: '', city: '', state: '', postal_code: '' }],
  }

  async function handleSubmit(values: EventFormValues) {
    if (readOnly) return

    try {
      const result = await updateEvent(event.id, values)
      if (!result.success) {
        toast.error('Failed to update event', { description: result.error })
        return
      }

      toast.success('Event updated', { description: result.data.name })
      router.push('/dashboard')
    } catch {
      toast.error('Failed to update event', {
        description: 'Something went wrong. Please try again.',
      })
    }
  }

  return (
    <EventEditorShell
      title={readOnly ? 'Event details' : 'Edit event'}
      description={getHeaderDescription(readOnly)}
      onBack={() => router.back()}
    >
      <EventForm
        mode="edit"
        readOnly={readOnly}
        defaultValues={defaultValues}
        onSubmit={handleSubmit}
        onCancel={() => router.back()}
      />
    </EventEditorShell>
  )
}
