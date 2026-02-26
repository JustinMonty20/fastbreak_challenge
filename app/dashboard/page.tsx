import { EventsList } from '@/components/dashboard/events-list'
import { EVENT_FILTER_ALL_SPORTS } from '@/lib/schemas/event-filters'
import { getDashboardData } from '@/app/actions/dashboard'

type SearchParamValue = string | string[] | undefined

interface DashboardPageProps {
  searchParams: Promise<Record<string, SearchParamValue>>
}

function getFirstSearchParam(value: SearchParamValue): string {
  if (Array.isArray(value)) return value[0] ?? ''
  return value ?? ''
}

export default async function DashboardPage({ searchParams }: DashboardPageProps) {
  const resolvedSearchParams = await searchParams
  const q = getFirstSearchParam(resolvedSearchParams.q).trim()
  const selectedSportType = getFirstSearchParam(resolvedSearchParams.sport_type).trim()
  const dashboardResult = await getDashboardData({
    q,
    sportType: selectedSportType || EVENT_FILTER_ALL_SPORTS,
  })

  const dashboardData = dashboardResult.success
    ? dashboardResult.data
    : {
        events: [],
        sportTypeOptions: [],
        currentUserId: '',
        fetchError: dashboardResult.error,
      }

  return (
    <EventsList
      initialEvents={dashboardData.events}
      currentUserId={dashboardData.currentUserId}
      initialQuery={{
        q,
        sportType: selectedSportType || EVENT_FILTER_ALL_SPORTS,
      }}
      sportTypeOptions={dashboardData.sportTypeOptions}
      fetchError={dashboardData.fetchError}
    />
  )
}
