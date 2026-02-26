'use client'

import { useRouter } from 'next/navigation'
import { ArrowLeftIcon } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { EventForm } from './event-form'
import { updateEvent } from '@/app/actions/events'
import type { EventWithVenues } from '@/lib/types/index'
import type { EventFormInputValues, EventFormValues } from '@/lib/schemas/event'

interface EditEventPageClientProps {
  event: EventWithVenues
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

export function EditEventPageClient({ event }: EditEventPageClientProps) {
  const router = useRouter()

  const defaultValues: EventFormInputValues = {
    name: event.name,
    start_date: toDateTimeLocalValue(event.start_date),
    end_date: toDateTimeLocalValue(event.end_date),
    sport_type: event.sport_type,
    description: event.description,
    venues:
      event.venues.length > 0
        ? event.venues.map((v) => ({ id: v.id, name: v.name, address: v.address }))
        : [{ name: '', address: '' }],
  }

  async function handleSubmit(values: EventFormValues) {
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
          <CardTitle>Edit event</CardTitle>
        </CardHeader>
        <CardContent>
          <EventForm
            defaultValues={defaultValues}
            onSubmit={handleSubmit}
            onCancel={() => router.back()}
          />
        </CardContent>
      </Card>
    </div>
  )
}
