'use client'

import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { EventForm } from '@/components/dashboard/event-form'
import { EventEditorShell } from '@/components/dashboard/event-editor-shell'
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
    <EventEditorShell title="Create event" onBack={() => router.back()}>
      <EventForm
        mode="create"
        defaultValues={{
          venues: [{ id: '', name: '', street_address: '', city: '', state: '', postal_code: '' }],
        }}
        onSubmit={handleSubmit}
        onCancel={() => router.back()}
      />
    </EventEditorShell>
  )
}
