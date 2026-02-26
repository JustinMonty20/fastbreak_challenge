'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Zap } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { signOut } from '@/app/auth/actions'
import { DashboardStickyHeader } from '@/components/dashboard/dashboard-page-shell'

interface DashboardHeaderProps {
  user: {
    name: string
    email: string
  }
}

export function DashboardHeader({ user }: DashboardHeaderProps) {
  const router = useRouter()
  const [isSigningOut, setIsSigningOut] = useState(false)

  async function handleSignOut() {
    setIsSigningOut(true)
    try {
      const result = await signOut()
      if (!result.success) {
        toast.error('Failed to sign out', { description: result.error })
        return
      }

      router.push('/login')
      router.refresh()
    } catch {
      toast.error('Failed to sign out', {
        description: 'Something went wrong. Please try again.',
      })
    } finally {
      setIsSigningOut(false)
    }
  }

  return (
    <DashboardStickyHeader>
      {/* Logo */}
      <div className="flex items-center gap-2 font-semibold text-sm">
        <Zap className="size-4 text-[var(--bright-aqua)]" />
        <span>Fastbreak</span>
      </div>

      {/* User info + sign out */}
      <div className="flex items-center gap-3">
        <div className="hidden sm:flex flex-col items-end">
          <span className="text-sm font-medium leading-tight">{user.name}</span>
          <span className="text-xs text-muted-foreground leading-tight">{user.email}</span>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleSignOut}
          disabled={isSigningOut}
        >
          Sign Out
        </Button>
      </div>
    </DashboardStickyHeader>
  )
}
