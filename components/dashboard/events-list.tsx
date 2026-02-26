'use client'

import { useEffect, useTransition, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import { PlusIcon, CalendarOffIcon, Loader2Icon } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { EventCard } from './event-card'
import { EventsTable } from './events-table'
import { DeleteEventDialog } from './delete-event-dialog'
import type { EventWithVenues } from '@/lib/types/index'
import {
  EVENT_FILTER_ALL_SPORTS,
  eventFiltersSchema,
  type EventFiltersValues,
} from '@/lib/schemas/event-filters'

const FILTER_DEBOUNCE_MS = 200

interface EventsListProps {
  initialEvents: EventWithVenues[]
  currentUserId: string
  initialQuery: {
    q: string
    sportType: string
  }
  sportTypeOptions: string[]
  fetchError?: string | null
}

function buildFilterQuery(values: EventFiltersValues): string {
  const params = new URLSearchParams()
  const trimmedQuery = values.q.trim()

  if (trimmedQuery.length > 0) {
    params.set('q', trimmedQuery)
  }
  if (values.sport_type !== EVENT_FILTER_ALL_SPORTS) {
    params.set('sport_type', values.sport_type)
  }

  return params.toString()
}

export function EventsList({
  initialEvents,
  currentUserId,
  initialQuery,
  sportTypeOptions,
  fetchError,
}: EventsListProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [events, setEvents] = useState<EventWithVenues[]>(initialEvents)
  const [deleteTarget, setDeleteTarget] = useState<EventWithVenues | null>(null)
  const [isPending, startTransition] = useTransition()

  const form = useForm<EventFiltersValues>({
    resolver: zodResolver(eventFiltersSchema),
    defaultValues: {
      q: initialQuery.q,
      sport_type: initialQuery.sportType || EVENT_FILTER_ALL_SPORTS,
    },
  })

  const watchedQuery = useWatch({
    control: form.control,
    name: 'q',
  })
  const watchedSportType = useWatch({
    control: form.control,
    name: 'sport_type',
  })
  const hasActiveFilters =
    (watchedQuery?.trim().length ?? 0) > 0 ||
    (watchedSportType ?? EVENT_FILTER_ALL_SPORTS) !== EVENT_FILTER_ALL_SPORTS

  function isFilterFieldFocused(): boolean {
    const activeElement = document.activeElement
    if (!(activeElement instanceof HTMLElement)) return false

    const fieldName = activeElement.getAttribute('name')
    return fieldName === 'q' || fieldName === 'sport_type'
  }

  useEffect(() => {
    setEvents(initialEvents)
  }, [initialEvents])

  useEffect(() => {
    const normalizedSportType = initialQuery.sportType || EVENT_FILTER_ALL_SPORTS
    const currentValues = form.getValues()

    if (
      currentValues.q !== initialQuery.q ||
      currentValues.sport_type !== normalizedSportType
    ) {
      if (isFilterFieldFocused()) return

      form.reset({
        q: initialQuery.q,
        sport_type: normalizedSportType,
      })
    }
  }, [form, initialQuery.q, initialQuery.sportType])

  useEffect(() => {
    if (typeof watchedQuery !== 'string' || typeof watchedSportType !== 'string') {
      return
    }

    const nextQuery = buildFilterQuery({
      q: watchedQuery,
      sport_type: watchedSportType,
    })
    const currentQuery = searchParams.toString()
    if (nextQuery === currentQuery) return

    const timeout = setTimeout(() => {
      startTransition(() => {
        const href = nextQuery.length > 0 ? `/dashboard?${nextQuery}` : '/dashboard'
        router.replace(href, { scroll: false })
      })
    }, FILTER_DEBOUNCE_MS)

    return () => clearTimeout(timeout)
  }, [watchedQuery, watchedSportType, searchParams, router, startTransition])

  function handleEdit(event: EventWithVenues) {
    router.push(`/dashboard/events/${event.id}/edit`)
  }

  function handleView(event: EventWithVenues) {
    router.push(`/dashboard/events/${event.id}`)
  }

  function handleDeleted(id: string) {
    const deleted = events.find((e) => e.id === id)
    setEvents((prev) => prev.filter((e) => e.id !== id))
    setDeleteTarget(null)
    toast.success('Event deleted', { description: deleted?.name })
  }

  function handleClearFilters() {
    form.reset({
      q: '',
      sport_type: EVENT_FILTER_ALL_SPORTS,
    })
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

      <Form {...form}>
        <form
          onSubmit={(event) => event.preventDefault()}
          className="mb-6 grid gap-4 rounded-xl border p-4 md:grid-cols-[1fr_220px_auto] md:items-end"
        >
          <FormField
            control={form.control}
            name="q"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Search event name</FormLabel>
                <FormControl>
                  <Input
                    placeholder="Search by event name..."
                    maxLength={100}
                    autoComplete="off"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="sport_type"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Sport type</FormLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <FormControl>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="All sports" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value={EVENT_FILTER_ALL_SPORTS}>All sports</SelectItem>
                    {sportTypeOptions.map((sportType) => (
                      <SelectItem key={sportType} value={sportType}>
                        {sportType}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="flex items-center gap-2 md:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={handleClearFilters}
              disabled={isPending || !hasActiveFilters}
            >
              Clear filters
            </Button>
            {isPending && (
              <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                <Loader2Icon className="size-3.5 animate-spin" />
                Updating...
              </span>
            )}
          </div>
        </form>
      </Form>

      {fetchError && (
        <div
          role="alert"
          className="mb-4 rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive"
        >
          {fetchError}
        </div>
      )}

      {/* Empty state */}
      {events.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-20 text-center">
          <CalendarOffIcon className="size-10 text-muted-foreground/40 mb-4" />
          <p className="text-sm font-medium text-muted-foreground">
            {hasActiveFilters ? 'No events match your filters' : 'No events yet'}
          </p>
          <p className="text-xs text-muted-foreground/60 mt-1 mb-4">
            {hasActiveFilters
              ? 'Try adjusting your search or sport selection.'
              : 'Get started by creating your first event.'}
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
              canManage={event.created_by === currentUserId}
              onEdit={() => handleEdit(event)}
              onDelete={() => setDeleteTarget(event)}
              onView={() => handleView(event)}
            />
          ))}
        </div>
      )}

      {/* Desktop: table */}
      {events.length > 0 && (
        <div className="hidden lg:block">
          <EventsTable
            events={events}
            currentUserId={currentUserId}
            onEdit={handleEdit}
            onDelete={(event) => setDeleteTarget(event)}
            onView={handleView}
          />
        </div>
      )}

      {/* Delete confirmation dialog */}
      <DeleteEventDialog
        event={deleteTarget}
        open={deleteTarget !== null}
        onOpenChange={(open) => { if (!open) setDeleteTarget(null) }}
        onSuccess={handleDeleted}
      />
    </div>
  )
}
