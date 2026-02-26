import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import { DashboardHeader } from '@/components/dashboard/dashboard-header'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const name =
    user.user_metadata?.full_name ?? user.user_metadata?.name ?? 'User'
  const email = user.email ?? ''

  return (
    <div className="min-h-screen bg-background">
      <DashboardHeader user={{ name, email }} />
      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
    </div>
  )
}
