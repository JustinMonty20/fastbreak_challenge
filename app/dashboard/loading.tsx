import { Skeleton } from '@/components/ui/skeleton'
import { EventsListSkeleton } from '@/components/skeletons/events-table-skeleton'

export default function DashboardLoading() {
  return (
    <div className="min-h-screen bg-background">
      {/* Skeleton navbar */}
      <div className="border-b bg-background sticky top-0 z-50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
          <Skeleton className="h-5 w-32" />
          <div className="flex items-center gap-3">
            <div className="flex flex-col items-end gap-1">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-3 w-36" />
            </div>
            <Skeleton className="h-8 w-20" />
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        {/* Skeleton page header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex flex-col gap-2">
            <Skeleton className="h-7 w-20" />
            <Skeleton className="h-4 w-56" />
          </div>
          <Skeleton className="h-9 w-32" />
        </div>

        <EventsListSkeleton />
      </main>
    </div>
  )
}
