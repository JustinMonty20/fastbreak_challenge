'use client'

import type { ReactNode } from 'react'
import { useFieldArray, useForm, useWatch, type FieldErrors } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2, PlusIcon, Trash2Icon } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Card, CardContent } from '@/components/ui/card'
import {
  EVENT_MAX_DATETIME_LOCAL,
  eventFormSchema,
  type EventFormInputValues,
  type EventFormValues,
} from '@/lib/schemas/event'

interface EventFormProps {
  defaultValues?: Partial<EventFormInputValues>
  onSubmit: (values: EventFormValues) => Promise<void>
  onCancel: () => void
}

interface FormFieldStackProps {
  children: ReactNode
}

function FormFieldStack({ children }: FormFieldStackProps) {
  return <FormItem className="flex flex-col gap-1.5">{children}</FormItem>
}

export function EventForm({ defaultValues, onSubmit, onCancel }: EventFormProps) {
  const form = useForm<EventFormInputValues, unknown, EventFormValues>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: {
      name: '',
      start_date: '',
      end_date: '',
      sport_type: '',
      description: null,
      venues: [{ name: '', address: '' }],
      ...defaultValues,
    },
  })

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'venues',
    keyName: 'fieldId',
  })

  const startDateTime = useWatch({
    control: form.control,
    name: 'start_date',
  })
  const isSubmitting = form.formState.isSubmitting

  function handleStartDateChange(nextStartDateTime: string, onChange: (value: string) => void) {
    onChange(nextStartDateTime)

    const currentEndDate = form.getValues('end_date')
    if (currentEndDate && nextStartDateTime && currentEndDate < nextStartDateTime) {
      form.setValue('end_date', '', {
        shouldDirty: true,
        shouldTouch: true,
        shouldValidate: true,
      })
      return
    }

    void form.trigger('end_date')
  }

  function handleEndDateChange(nextEndDate: string, onChange: (value: string) => void) {
    onChange(nextEndDate)
    void form.trigger('end_date')
  }

  function handleInvalidSubmit(errors: FieldErrors<EventFormInputValues>) {
    const venueListErrors = Array.isArray(errors.venues) ? errors.venues : []
    const firstVenueError = venueListErrors.find((venueError) => venueError?.name || venueError?.address)

    const description =
      errors.name?.message ||
      errors.start_date?.message ||
      errors.end_date?.message ||
      errors.sport_type?.message ||
      errors.description?.message ||
      errors.venues?.root?.message ||
      (typeof errors.venues?.message === 'string' ? errors.venues.message : undefined) ||
      firstVenueError?.name?.message ||
      firstVenueError?.address?.message ||
      'Please review the highlighted fields and try again.'

    toast.error('Unable to save event', { description })
  }

  const venueListErrors = Array.isArray(form.formState.errors.venues) ? form.formState.errors.venues : []
  const hasVenueFieldErrors = venueListErrors.some((venueError) => venueError?.name || venueError?.address)

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit, handleInvalidSubmit)} className="flex flex-col gap-4">
        {/* Event name */}
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormFieldStack>
              <FormLabel>Event name</FormLabel>
              <FormControl>
                <Input placeholder="Spring Showdown" {...field} />
              </FormControl>
              <FormMessage />
            </FormFieldStack>
          )}
        />

        {/* Date/times — side-by-side on larger screens */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="start_date"
            render={({ field }) => (
              <FormFieldStack>
                <FormLabel>Start date and time</FormLabel>
                <FormControl>
                  <Input
                    type="datetime-local"
                    max={EVENT_MAX_DATETIME_LOCAL}
                    {...field}
                    onChange={(event) => handleStartDateChange(event.target.value, field.onChange)}
                  />
                </FormControl>
                <FormMessage />
              </FormFieldStack>
            )}
          />
          <FormField
            control={form.control}
            name="end_date"
            render={({ field }) => (
              <FormFieldStack>
                <FormLabel>End date and time</FormLabel>
                <FormControl>
                  <Input
                    type="datetime-local"
                    min={startDateTime || undefined}
                    max={EVENT_MAX_DATETIME_LOCAL}
                    {...field}
                    onChange={(event) => handleEndDateChange(event.target.value, field.onChange)}
                  />
                </FormControl>
                <FormMessage />
              </FormFieldStack>
            )}
          />
        </div>

        {/* Sport type */}
        <FormField
          control={form.control}
          name="sport_type"
          render={({ field }) => (
            <FormFieldStack>
              <FormLabel>Sport</FormLabel>
              <FormControl>
                <Input placeholder="Basketball" maxLength={25} {...field} />
              </FormControl>
              <FormMessage />
            </FormFieldStack>
          )}
        />

        {/* Description */}
        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormFieldStack>
              <FormLabel>
                Description <span className="text-muted-foreground">(optional)</span>
              </FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Add a brief description…"
                  rows={3}
                  value={field.value ?? ''}
                  onChange={(e) => field.onChange(e.target.value || null)}
                />
              </FormControl>
              <FormMessage />
            </FormFieldStack>
          )}
        />

        {/* Venues */}
        <div className="flex flex-col gap-3">
          <p className="text-sm font-medium leading-none">Venues</p>

          {fields.map((fieldItem, index) => (
            <Card key={fieldItem.fieldId} className="bg-muted/30">
              <CardContent className="pt-4 pb-4 flex flex-col gap-3">
                <FormField
                  control={form.control}
                  name={`venues.${index}.name`}
                  render={({ field }) => (
                    <FormFieldStack>
                      <FormLabel>Venue name</FormLabel>
                      <FormControl>
                        <Input placeholder="Madison Square Garden" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormFieldStack>
                  )}
                />

                <FormField
                  control={form.control}
                  name={`venues.${index}.address`}
                  render={({ field }) => (
                    <FormFieldStack>
                      <FormLabel>Address</FormLabel>
                      <FormControl>
                        <Input placeholder="4 Pennsylvania Plaza, New York, NY 10001" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormFieldStack>
                  )}
                />

                <div className="flex justify-end">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => remove(index)}
                    disabled={fields.length === 1}
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2Icon className="size-4" />
                    Remove venue
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}

          {/* Root-level venues error (e.g. "At least one venue is required") */}
          {form.formState.errors.venues?.root?.message && (
            <p className="text-destructive text-sm">
              {form.formState.errors.venues.root.message}
            </p>
          )}
          {typeof form.formState.errors.venues?.message === 'string' && (
            <p className="text-destructive text-sm">
              {form.formState.errors.venues.message}
            </p>
          )}
          {hasVenueFieldErrors && (
            <p className="text-destructive text-sm">
              Please complete all venue fields.
            </p>
          )}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => append({ name: '', address: '' })}
            className="self-start"
          >
            <PlusIcon className="size-4" />
            Add venue
          </Button>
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
    </Form>
  )
}
