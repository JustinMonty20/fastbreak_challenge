'use client'

import { useRouter } from 'next/navigation'
import { ArrowLeftIcon } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { EventForm } from './event-form'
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
    <div className="max-w-lg mx-auto">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => router.back()}
        className="-ml-2 mb-4"
      >
        <ArrowLeftIcon className="size-4" />
        Back
      </Button>
      <Card>
        <CardHeader>
          <CardTitle>{readOnly ? 'Event details' : 'Edit event'}</CardTitle>
          <CardDescription>{getHeaderDescription(readOnly)}</CardDescription>
        </CardHeader>
        <CardContent>
          <EventForm
            mode="edit"
            readOnly={readOnly}
            defaultValues={defaultValues}
            onSubmit={handleSubmit}
            onCancel={() => router.back()}
          />
        </CardContent>
      </Card>
    </div>
  )
}
