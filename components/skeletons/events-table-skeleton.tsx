import { Skeleton } from '@/components/ui/skeleton'
import { EventCardSkeleton } from './event-card-skeleton'

export function EventsListSkeleton() {
  return (
    <>
      {/* Mobile / tablet cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 lg:hidden">
        {Array.from({ length: 4 }).map((_, i) => (
          <EventCardSkeleton key={i} />
        ))}
      </div>

      {/* Desktop table */}
      <div className="hidden lg:block rounded-xl border overflow-hidden">
        {/* Header row */}
        <div className="flex items-center gap-6 px-4 py-3 border-b bg-muted/40">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-4 w-16 ml-auto" />
        </div>
        {/* Data rows */}
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center gap-6 px-4 py-4 border-b last:border-0">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-5 w-20 rounded-full" />
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-4 w-44" />
            <div className="ml-auto flex gap-2">
              <Skeleton className="size-8 rounded-md" />
              <Skeleton className="size-8 rounded-md" />
            </div>
          </div>
        ))}
      </div>
    </>
  )
}
