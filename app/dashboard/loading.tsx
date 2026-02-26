import { Skeleton } from '@/components/ui/skeleton'
import { EventsListSkeleton } from '@/components/skeletons/events-table-skeleton'
import {
  DashboardPageShell,
  DashboardStickyHeader,
} from '@/components/dashboard/dashboard-page-shell'

export default function DashboardLoading() {
  const header = (
    <DashboardStickyHeader>
      <>
        <Skeleton className="h-5 w-32" />
        <div className="flex items-center gap-3">
          <div className="flex flex-col items-end gap-1">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-3 w-36" />
          </div>
          <Skeleton className="h-8 w-20" />
        </div>
      </>
    </DashboardStickyHeader>
  )

  return (
    <DashboardPageShell header={header}>
      {/* Skeleton page header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-7 w-20" />
          <Skeleton className="h-4 w-56" />
        </div>
        <Skeleton className="h-9 w-32" />
      </div>

      <EventsListSkeleton />
    </DashboardPageShell>
  )
}
