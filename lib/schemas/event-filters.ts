import { z } from 'zod'

export const EVENT_FILTER_ALL_SPORTS = 'all'

export const eventFiltersSchema = z.object({
  q: z.string().max(100, 'Search must be 100 characters or fewer'),
  sport_type: z.string().min(1, 'Sport type is required'),
})

export type EventFiltersValues = z.infer<typeof eventFiltersSchema>
