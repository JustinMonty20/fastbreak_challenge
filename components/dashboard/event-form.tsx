'use client'

import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { SPORT_TYPES, type EventPayload } from '@/lib/events'

interface EventFormProps {
  defaultValues?: EventPayload
  onSubmit: (payload: EventPayload) => void
  onCancel: () => void
  isSubmitting?: boolean
}

const EMPTY: EventPayload = {
  name: '',
  date: '',
  venue: '',
  sport_type: 'Basketball',
  description: null,
}

export function EventForm({
  defaultValues,
  onSubmit,
  onCancel,
  isSubmitting = false,
}: EventFormProps) {
  const [values, setValues] = useState<EventPayload>(defaultValues ?? EMPTY)

  function set<K extends keyof EventPayload>(key: K, value: EventPayload[K]) {
    setValues((prev) => ({ ...prev, [key]: value }))
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!values.name.trim() || !values.date || !values.venue.trim() || !values.sport_type) return
    onSubmit({
      ...values,
      description: values.description?.trim() || null,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {/* Name */}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="name">Event name</Label>
        <Input
          id="name"
          value={values.name}
          onChange={(e) => set('name', e.target.value)}
          placeholder="Spring Showdown"
          required
        />
      </div>

      {/* Date */}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="date">Date</Label>
        <Input
          id="date"
          type="date"
          value={values.date}
          onChange={(e) => set('date', e.target.value)}
          required
        />
      </div>

      {/* Venue */}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="venue">Venue</Label>
        <Input
          id="venue"
          value={values.venue}
          onChange={(e) => set('venue', e.target.value)}
          placeholder="Madison Square Garden"
          required
        />
      </div>

      {/* Sport type */}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="sport_type">Sport</Label>
        <Select
          value={values.sport_type}
          onValueChange={(v) => set('sport_type', v as EventPayload['sport_type'])}
        >
          <SelectTrigger id="sport_type">
            <SelectValue placeholder="Select a sport" />
          </SelectTrigger>
          <SelectContent>
            {SPORT_TYPES.map((s) => (
              <SelectItem key={s} value={s}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Description */}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="description">
          Description <span className="text-muted-foreground">(optional)</span>
        </Label>
        <Textarea
          id="description"
          value={values.description ?? ''}
          onChange={(e) => set('description', e.target.value || null)}
          placeholder="Add a brief description…"
          rows={3}
        />
      </div>

      {/* Actions */}
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="size-4 animate-spin" />}
          Save
        </Button>
      </div>
    </form>
  )
}
