import { z } from 'zod/v3'

export const EVENT_MAX_DATETIME_LOCAL = '2040-12-31T23:59'
const EVENT_MAX_TIMESTAMP = Date.parse('2040-12-31T23:59:59.999Z')
const LOCAL_DATETIME_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/
const ISO_DATETIME_WITH_ZONE_REGEX =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/

function normalizeSportType(value: string): string {
  return value
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .replace(/\b[a-z]/g, (char) => char.toUpperCase())
}

function normalizeVenueText(value: string): string {
  return value.trim().replace(/\s+/g, ' ')
}

function normalizeVenueState(value: string): string {
  return normalizeVenueText(value).toUpperCase()
}

function normalizeVenuePostalCode(value: string): string {
  return value.trim().toUpperCase().replace(/\s+/g, '')
}

function toCanonicalVenueIdentityKey(venue: {
  name: string
  street_address: string
  city: string
  state: string
  postal_code: string
}): string {
  return [
    venue.name.toLowerCase(),
    venue.street_address.toLowerCase(),
    venue.city.toLowerCase(),
    venue.state.toUpperCase(),
    venue.postal_code.toUpperCase(),
  ].join('|')
}

function normalizeDateTime(
  value: string,
  ctx: z.RefinementCtx,
  label: string
): string {
  const normalized = value.trim()
  const isLocalDateTime = LOCAL_DATETIME_REGEX.test(normalized)
  const isIsoDateTimeWithZone = ISO_DATETIME_WITH_ZONE_REGEX.test(normalized)

  if (!isLocalDateTime && !isIsoDateTimeWithZone) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: `${label} must include both date and time`,
    })
    return z.NEVER
  }

  const parsed = new Date(normalized)
  if (Number.isNaN(parsed.getTime())) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: `${label} is invalid`,
    })
    return z.NEVER
  }

  return parsed.toISOString()
}

function normalizeOptionalVenueId(value: string | undefined): string | undefined {
  if (value === '') {
    return undefined
  }

  return value
}

function normalizeDescription(value: string | null | undefined): string | null {
  if (value == null) {
    return null
  }

  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

const venueIdSchema = z
  .string()
  .uuid()
  .or(z.literal(''))
  .optional()
  .transform((value) => normalizeOptionalVenueId(value))

const descriptionSchema = z
  .string()
  .max(100, 'Description must be 100 characters or fewer')
  .nullable()
  .optional()
  .transform((value) => normalizeDescription(value))

// A venue item in the form. `id` is present for existing DB venues (edit), absent for new venues.
export const venueFormItemSchema = z.object({
  // Hidden inputs post empty string for unset values; normalize to undefined for new venues.
  id: venueIdSchema,
  name: z
    .string()
    .transform((value) => normalizeVenueText(value))
    .pipe(z.string().min(1, 'Venue name is required').max(100, 'Venue name must be 100 characters or fewer')),
  street_address: z
    .string()
    .transform((value) => normalizeVenueText(value))
    .pipe(z.string().min(1, 'Street address is required').max(200, 'Street address must be 200 characters or fewer')),
  city: z
    .string()
    .transform((value) => normalizeVenueText(value))
    .pipe(z.string().min(1, 'City is required').max(100, 'City must be 100 characters or fewer')),
  state: z
    .string()
    .transform((value) => normalizeVenueState(value))
    .pipe(z.string().regex(/^[A-Z]{2}$/, 'State must be a valid 2-letter US code')),
  postal_code: z
    .string()
    .transform((value) => normalizeVenuePostalCode(value))
    .pipe(z.string().regex(/^\d{5}(-\d{4})?$/, 'Postal code must be a valid US ZIP code')),
})

export const eventFormSchema = z.object({
  name: z.string().min(1, 'Event name is required').max(100, 'Event name must be 100 characters or fewer'),
  start_date: z
    .string()
    .min(1, 'Start date and time are required')
    .transform((value, ctx) => normalizeDateTime(value, ctx, 'Start date and time')),
  end_date: z
    .string()
    .min(1, 'End date and time are required')
    .transform((value, ctx) => normalizeDateTime(value, ctx, 'End date and time')),
  sport_type: z
    .string()
    .transform((value) => normalizeSportType(value))
    .pipe(
      z
        .string()
        .min(1, 'Sport type is required')
        .max(25, 'Sport type must be 25 characters or fewer')
    ),
  description: descriptionSchema,
  venues: z.array(venueFormItemSchema).min(1, 'At least one venue is required'),
}).superRefine((data, ctx) => {
  const seenVenueIdentityKeys = new Set<string>()

  data.venues.forEach((venue, index) => {
    const identityKey = toCanonicalVenueIdentityKey(venue)
    if (seenVenueIdentityKeys.has(identityKey)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Duplicate venue is not allowed on the same event',
        path: ['venues', index, 'name'],
      })
      return
    }

    seenVenueIdentityKeys.add(identityKey)
  })

  const startTimestamp = Date.parse(data.start_date)
  const endTimestamp = Date.parse(data.end_date)

  if (startTimestamp > EVENT_MAX_TIMESTAMP) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Start date and time cannot be after 2040-12-31 23:59',
      path: ['start_date'],
    })
  }

  if (endTimestamp > EVENT_MAX_TIMESTAMP) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'End date and time cannot be after 2040-12-31 23:59',
      path: ['end_date'],
    })
  }

  if (endTimestamp < startTimestamp) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'End date and time cannot be before start date and time',
      path: ['end_date'],
    })
  }
})

export type EventFormValues = z.output<typeof eventFormSchema>
export type EventFormInputValues = z.input<typeof eventFormSchema>
export type VenueFormItem = z.output<typeof venueFormItemSchema>
export type VenueFormInputItem = z.input<typeof venueFormItemSchema>
