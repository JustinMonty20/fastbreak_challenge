import { cn } from '@/lib/utils'

interface DashboardPageShellProps {
  children: React.ReactNode
  header?: React.ReactNode
  mainClassName?: string
}

interface DashboardStickyHeaderProps {
  children: React.ReactNode
}

export function DashboardPageShell({
  children,
  header,
  mainClassName,
}: DashboardPageShellProps) {
  return (
    <div className="min-h-screen bg-background">
      {header}
      <main className={cn('mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8', mainClassName)}>
        {children}
      </main>
    </div>
  )
}

export function DashboardStickyHeader({ children }: DashboardStickyHeaderProps) {
  return (
    <header className="border-b bg-background sticky top-0 z-50">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
        {children}
      </div>
    </header>
  )
}
