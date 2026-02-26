import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import { DashboardHeader } from '@/components/dashboard/dashboard-header'
import { DashboardPageShell } from '@/components/dashboard/dashboard-page-shell'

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
    <DashboardPageShell header={<DashboardHeader user={{ name, email }} />}>
      {children}
    </DashboardPageShell>
  )
}
