import { CalendarIcon, InfoIcon, MapPinIcon, PencilIcon, Trash2Icon } from 'lucide-react'
import { Card, CardContent, CardFooter } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import type { EventWithVenues } from '@/lib/types/index'

function truncate(text: string, max: number) {
  return text.length > max ? text.slice(0, max).trimEnd() + '…' : text
}

interface EventCardProps {
  event: EventWithVenues
  canManage: boolean
  onEdit?: () => void
  onDelete?: () => void
  onView?: () => void
}

export function EventCard({ event, canManage, onEdit, onDelete, onView }: EventCardProps) {
  const dateTimeFormatter = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
  const formattedDateRange = [
    dateTimeFormatter.format(new Date(event.start_date)),
    dateTimeFormatter.format(new Date(event.end_date)),
  ].join(' - ')

  const venueName = event.venues[0]?.name ?? '—'

  return (
    <Card className="flex flex-col">
      <CardContent className="flex-1 pt-6 flex flex-col gap-3">
        {/* Name + badge */}
        <div className="flex items-start justify-between gap-2">
          <p className="font-semibold text-sm leading-snug">{event.name}</p>
          <Badge variant="secondary" className="shrink-0 text-xs">
            {event.sport_type}
          </Badge>
        </div>

        {/* Date */}
        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <CalendarIcon className="size-3.5 shrink-0" />
          <span>{formattedDateRange}</span>
        </div>

        {/* Venue */}
        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <MapPinIcon className="size-3.5 shrink-0" />
          <span>{venueName}</span>
        </div>

        {/* Description */}
        {event.description ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <p className="text-sm text-muted-foreground cursor-default">
                {truncate(event.description, 25)}
              </p>
            </TooltipTrigger>
            <TooltipContent className="max-w-xs">
              {truncate(event.description, 75)}
            </TooltipContent>
          </Tooltip>
        ) : (
          <p className="text-sm text-muted-foreground/50 italic">No description</p>
        )}
      </CardContent>

      {canManage && onEdit && onDelete && (
        <CardFooter className="border-t pt-4 flex gap-2">
          <Button variant="outline" size="sm" onClick={onEdit} className="flex-1">
            <PencilIcon className="size-3.5" />
            Edit
          </Button>
          <Button variant="outline" size="sm" onClick={onDelete} className="flex-1 text-destructive hover:text-destructive">
            <Trash2Icon className="size-3.5" />
            Delete
          </Button>
        </CardFooter>
      )}
      {!canManage && onView && (
        <CardFooter className="border-t pt-4">
          <Button variant="outline" size="sm" onClick={onView} className="w-full">
            <InfoIcon className="size-3.5" />
            View
          </Button>
        </CardFooter>
      )}
    </Card>
  )
}
