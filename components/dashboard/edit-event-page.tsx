'use client'

import { useRouter } from 'next/navigation'
import { ArrowLeftIcon } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { EventForm } from './event-form'
import { type Event, type EventPayload } from '@/lib/events'

interface EditEventPageClientProps {
  event: Event
}

export function EditEventPageClient({ event }: EditEventPageClientProps) {
  const defaultValues = {
    name: event.name,
    date: event.date,
    venue: event.venue,
    sport_type: event.sport_type,
    description: event.description,
  }
  const router = useRouter()

  function handleSubmit(payload: EventPayload) {
    toast.success('Event updated', { description: payload.name })
    router.push('/dashboard')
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
