import { Skeleton } from '@/components/ui/skeleton'

interface PageLoaderProps {
  rows?: number
}

export function PageLoader({ rows = 3 }: PageLoaderProps) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-zinc-950">
      <div className="flex flex-col gap-3 w-full max-w-sm">
        {Array.from({ length: rows }).map((_, i) => (
          <Skeleton key={i} className="h-8 w-full" />
        ))}
      </div>
    </div>
  )
}
