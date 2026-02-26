'use client'

import { useRouter } from 'next/navigation'
import { ArrowLeftIcon } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { EventForm } from '@/components/dashboard/event-form'
import { createEvent } from '@/app/actions/events'
import type { EventFormValues } from '@/lib/schemas/event'

export default function NewEventPage() {
  const router = useRouter()

  async function handleSubmit(values: EventFormValues) {
    try {
      const result = await createEvent(values)
      if (!result.success) {
        toast.error('Failed to create event', { description: result.error })
        return
      }

      toast.success('Event created', { description: result.data.name })
      router.push('/dashboard')
    } catch {
      toast.error('Failed to create event', {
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
          <CardTitle>Create event</CardTitle>
        </CardHeader>
        <CardContent>
          <EventForm
            mode="create"
            defaultValues={{
              venues: [{ id: '', name: '', street_address: '', city: '', state: '', postal_code: '' }],
            }}
            onSubmit={handleSubmit}
            onCancel={() => router.back()}
          />
        </CardContent>
      </Card>
    </div>
  )
}
