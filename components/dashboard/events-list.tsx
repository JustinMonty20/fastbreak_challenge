'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { PlusIcon, CalendarOffIcon } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { EventCard } from './event-card'
import { EventsTable } from './events-table'
import { DeleteEventDialog } from './delete-event-dialog'
import { MOCK_EVENTS, type Event } from '@/lib/events'

export function EventsList() {
  const router = useRouter()
  const [events, setEvents] = useState<Event[]>(MOCK_EVENTS)
  const [deleteTarget, setDeleteTarget] = useState<Event | null>(null)

  function handleEdit(event: Event) {
    router.push(`/dashboard/events/${event.id}/edit`)
  }

  function handleDeleted(id: string) {
    const deleted = events.find((e) => e.id === id)
    setEvents((prev) => prev.filter((e) => e.id !== id))
    setDeleteTarget(null)
    toast.success('Event deleted', { description: deleted?.name })
  }

  return (
    <div>
      {/* Page header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Events</h1>
          <p className="text-sm text-muted-foreground mt-1">
            View and manage events. 
          </p>
        </div>
        <Button onClick={() => router.push('/dashboard/events/new')}>
          <PlusIcon className="size-4" />
          Create Event
        </Button>
      </div>

      {/* Empty state */}
      {events.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-20 text-center">
          <CalendarOffIcon className="size-10 text-muted-foreground/40 mb-4" />
          <p className="text-sm font-medium text-muted-foreground">No events yet</p>
          <p className="text-xs text-muted-foreground/60 mt-1 mb-4">
            Get started by creating your first event.
          </p>
          <Button variant="outline" size="sm" onClick={() => router.push('/dashboard/events/new')}>
            <PlusIcon className="size-4" />
            Create Event
          </Button>
        </div>
      )}

      {/* Mobile / tablet: card grid */}
      {events.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 lg:hidden">
          {events.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              onEdit={() => handleEdit(event)}
              onDelete={() => setDeleteTarget(event)}
            />
          ))}
        </div>
      )}

      {/* Desktop: table */}
      {events.length > 0 && (
        <div className="hidden lg:block">
          <EventsTable
            events={events}
            onEdit={handleEdit}
            onDelete={(event) => setDeleteTarget(event)}
          />
        </div>
      )}

      {/* Delete confirmation stays as a dialog */}
      <DeleteEventDialog
        event={deleteTarget}
        open={deleteTarget !== null}
        onOpenChange={(open) => { if (!open) setDeleteTarget(null) }}
        onSuccess={handleDeleted}
      />
    </div>
  )
}
