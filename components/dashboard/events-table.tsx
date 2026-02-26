import { InfoIcon, PencilIcon, Trash2Icon } from 'lucide-react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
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

interface EventsTableProps {
  events: EventWithVenues[]
  currentUserId: string
  onEdit: (event: EventWithVenues) => void
  onDelete: (event: EventWithVenues) => void
  onView: (event: EventWithVenues) => void
}

export function EventsTable({ events, currentUserId, onEdit, onDelete, onView }: EventsTableProps) {
  return (
    <div className="rounded-xl border overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/40 hover:bg-muted/40">
            <TableHead className="w-[220px]">Name</TableHead>
            <TableHead className="w-[130px]">Sport</TableHead>
            <TableHead className="w-[260px]">Schedule</TableHead>
            <TableHead className="w-[200px]">Venue</TableHead>
            <TableHead>Description</TableHead>
            <TableHead className="w-[90px] text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {events.map((event) => {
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
            const hasMultipleVenues = event.venues.length > 1
            const canManage = event.created_by === currentUserId

            return (
              <TableRow key={event.id}>
                <TableCell className="font-medium">{event.name}</TableCell>
                <TableCell>
                  <Badge variant="secondary">{event.sport_type}</Badge>
                </TableCell>
                <TableCell className="text-muted-foreground">{formattedDateRange}</TableCell>
                <TableCell className="text-muted-foreground">
                  {hasMultipleVenues ? (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <span className="cursor-default underline decoration-dotted underline-offset-4">
                          {venueName} +{event.venues.length - 1} more
                        </span>
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs">
                        {event.venues.map((venue) => (
                          <p key={venue.id}>{venue.name}</p>
                        ))}
                      </TooltipContent>
                    </Tooltip>
                  ) : (
                    venueName
                  )}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {event.description ? (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <span className="cursor-default">
                          {truncate(event.description, 25)}
                        </span>
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs">
                        {truncate(event.description, 75)}
                      </TooltipContent>
                    </Tooltip>
                  ) : (
                    <span className="italic opacity-40">—</span>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  {canManage ? (
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => onEdit(event)}
                        aria-label={`Edit ${event.name}`}
                      >
                        <PencilIcon className="size-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => onDelete(event)}
                        aria-label={`Delete ${event.name}`}
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2Icon className="size-4" />
                      </Button>
                    </div>
                  ) : (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => onView(event)}
                      aria-label={`View ${event.name}`}
                    >
                      <InfoIcon className="size-4" />
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
