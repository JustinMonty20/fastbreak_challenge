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
import { Card, CardContent } from '@/components/ui/card'
import { US_STATE_OPTIONS } from '@/lib/us-states'
import {
  EVENT_MAX_DATETIME_LOCAL,
  eventFormSchema,
  type EventFormInputValues,
  type EventFormValues,
} from '@/lib/schemas/event'

type EventFormMode = 'create' | 'edit'

interface EventFormProps {
  defaultValues?: Partial<EventFormInputValues>
  onSubmit: (values: EventFormValues) => Promise<void>
  onCancel: () => void
  mode?: EventFormMode
  readOnly?: boolean
}

interface FormFieldStackProps {
  children: ReactNode
}

function FormFieldStack({ children }: FormFieldStackProps) {
  return <FormItem className="flex flex-col gap-1.5">{children}</FormItem>
}

export function EventForm({
  defaultValues,
  onSubmit,
  onCancel,
  mode = 'create',
  readOnly = false,
}: EventFormProps) {
  const form = useForm<EventFormInputValues, unknown, EventFormValues>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: {
      name: '',
      start_date: '',
      end_date: '',
      sport_type: '',
      description: null,
      venues: [{ id: '', name: '', street_address: '', city: '', state: '', postal_code: '' }],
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
  const watchedVenues = useWatch({
    control: form.control,
    name: 'venues',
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
    const firstVenueError = venueListErrors.find(
      (venueError) =>
        venueError?.name ||
        venueError?.street_address ||
        venueError?.city ||
        venueError?.state ||
        venueError?.postal_code
    )

    const description =
      errors.name?.message ||
      errors.start_date?.message ||
      errors.end_date?.message ||
      errors.sport_type?.message ||
      errors.description?.message ||
      errors.venues?.root?.message ||
      (typeof errors.venues?.message === 'string' ? errors.venues.message : undefined) ||
      firstVenueError?.name?.message ||
      firstVenueError?.street_address?.message ||
      firstVenueError?.city?.message ||
      firstVenueError?.state?.message ||
      firstVenueError?.postal_code?.message ||
      'Please review the highlighted fields and try again.'

    toast.error('Unable to save event', { description })
  }

  const venueListErrors = Array.isArray(form.formState.errors.venues) ? form.formState.errors.venues : []
  const hasVenueFieldErrors = venueListErrors.some(
    (venueError) =>
      venueError?.name ||
      venueError?.street_address ||
      venueError?.city ||
      venueError?.state ||
      venueError?.postal_code
  )

  const isReadOnly = readOnly

  return (
    <Form {...form}>
      <form
        onSubmit={isReadOnly ? (event) => event.preventDefault() : form.handleSubmit(onSubmit, handleInvalidSubmit)}
        className="flex flex-col gap-4"
      >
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
                    readOnly={isReadOnly}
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
                    readOnly={isReadOnly}
                    onChange={(event) => handleEndDateChange(event.target.value, field.onChange)}
                  />
                </FormControl>
                <FormMessage />
              </FormFieldStack>
            )}
          />
        </div>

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
                  placeholder="Add a brief description..."
                  rows={3}
                  value={field.value ?? ''}
                  readOnly={isReadOnly}
                  onChange={(e) => field.onChange(e.target.value || null)}
                />
              </FormControl>
              <FormMessage />
            </FormFieldStack>
          )}
        />

        <div className="flex flex-col gap-3">
          <p className="text-sm font-medium leading-none">Venues</p>

          {fields.map((fieldItem, index) => {
            const isExistingVenue = mode === 'edit' && Boolean(watchedVenues?.[index]?.id)

            return (
              <Card key={fieldItem.fieldId} className="bg-muted/30">
                <CardContent className="pt-4 pb-4 flex flex-col gap-3">
                  <input type="hidden" {...form.register(`venues.${index}.id`)} />

                  <FormField
                    control={form.control}
                    name={`venues.${index}.name`}
                    render={({ field }) => (
                      <FormFieldStack>
                        <FormLabel>Venue name</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Madison Square Garden"
                            readOnly={isExistingVenue || isReadOnly}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormFieldStack>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name={`venues.${index}.street_address`}
                    render={({ field }) => (
                      <FormFieldStack>
                        <FormLabel>Street address</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="4 Pennsylvania Plaza"
                            readOnly={isExistingVenue || isReadOnly}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormFieldStack>
                    )}
                  />

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <FormField
                      control={form.control}
                      name={`venues.${index}.city`}
                      render={({ field }) => (
                        <FormFieldStack>
                          <FormLabel>City</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="New York"
                              readOnly={isExistingVenue || isReadOnly}
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormFieldStack>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name={`venues.${index}.state`}
                      render={({ field }) => (
                        <FormFieldStack>
                          <FormLabel>State</FormLabel>
                          <Select
                            value={field.value}
                            onValueChange={field.onChange}
                            disabled={isExistingVenue || isReadOnly}
                          >
                            <FormControl>
                              <SelectTrigger className="w-full">
                                <SelectValue placeholder="Select state" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent
                              position="popper"
                              align="start"
                              className="w-[var(--radix-select-trigger-width)] max-h-[40vh] sm:max-h-60"
                            >
                              {US_STATE_OPTIONS.map((stateOption) => (
                                <SelectItem key={stateOption.code} value={stateOption.code}>
                                  {stateOption.name} ({stateOption.code})
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormFieldStack>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name={`venues.${index}.postal_code`}
                      render={({ field }) => (
                        <FormFieldStack>
                          <FormLabel>Postal code</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="10001"
                              inputMode="numeric"
                              autoComplete="postal-code"
                              maxLength={10}
                              pattern="[0-9]{5}(-[0-9]{4})?"
                              title="Enter a valid US ZIP code (12345 or 12345-6789)"
                              readOnly={isExistingVenue || isReadOnly}
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormFieldStack>
                      )}
                    />
                  </div>

                  {!isReadOnly && (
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
                  )}
                </CardContent>
              </Card>
            )
          })}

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

          {!isReadOnly && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => append({ id: '', name: '', street_address: '', city: '', state: '', postal_code: '' })}
              className="self-start"
            >
              <PlusIcon className="size-4" />
              Add venue
            </Button>
          )}
        </div>

        {isReadOnly ? (
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onCancel}>
              Back
            </Button>
          </div>
        ) : (
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="size-4 animate-spin" />}
              Save
            </Button>
          </div>
        )}
      </form>
    </Form>
  )
}
