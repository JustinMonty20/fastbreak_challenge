import { z } from 'zod'

export const EVENT_MAX_DATE = '2040-12-31'

function normalizeSportType(value: string): string {
  return value
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .replace(/\b[a-z]/g, (char) => char.toUpperCase())
}

// A venue item in the form. `id` is present for existing DB venues (edit), absent for new venues.
export const venueFormItemSchema = z.object({
  // Hidden inputs post empty string for unset values; normalize to undefined for new venues.
  id: z.preprocess(
    (value) => (value === '' ? undefined : value),
    z.string().uuid().optional()
  ),
  name: z.string().min(1, 'Venue name is required').max(100, 'Venue name must be 100 characters or fewer'),
  address: z.string().min(1, 'Address is required').max(200, 'Address must be 200 characters or fewer'),
})

export const eventFormSchema = z.object({
  name: z.string().min(1, 'Event name is required').max(100, 'Event name must be 100 characters or fewer'),
  start_date: z.string().min(1, 'Start date is required').regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format'),
  end_date: z.string().min(1, 'End date is required').regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format'),
  sport_type: z
    .string()
    .transform((value) => normalizeSportType(value))
    .pipe(
      z
        .string()
        .min(1, 'Sport type is required')
        .max(25, 'Sport type must be 25 characters or fewer')
    ),
  description: z.string().max(100, 'Description must be 100 characters or fewer').optional().nullable(),
  venues: z.array(venueFormItemSchema).min(1, 'At least one venue is required'),
}).superRefine((data, ctx) => {
  if (data.start_date && data.start_date > EVENT_MAX_DATE) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Start date cannot be after 2040-12-31',
      path: ['start_date'],
    })
  }

  if (data.end_date && data.end_date > EVENT_MAX_DATE) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'End date cannot be after 2040-12-31',
      path: ['end_date'],
    })
  }

  if (data.start_date && data.end_date && data.end_date < data.start_date) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'End date cannot be before start date',
      path: ['end_date'],
    })
  }
})

export type EventFormValues = z.output<typeof eventFormSchema>
export type EventFormInputValues = z.input<typeof eventFormSchema>
export type VenueFormItem = z.output<typeof venueFormItemSchema>
export type VenueFormInputItem = z.input<typeof venueFormItemSchema>
