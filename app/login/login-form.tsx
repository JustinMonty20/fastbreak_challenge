'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Script from 'next/script'
import { createClient } from '@/utils/supabase/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

declare global {
  interface Window {
    google: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string
            callback: (response: { credential: string }) => void
          }) => void
          renderButton: (
            element: HTMLElement,
            config: {
              theme?: string
              size?: string
              text?: string
              shape?: string
              width?: number
            }
          ) => void
        }
      }
    }
  }
}

export default function LoginForm() {
  const router = useRouter()
  const buttonContainerRef = useRef<HTMLDivElement>(null)
  const [error, setError] = useState<string | null>(null)

  const handleCredential = useCallback(async ({ credential }: { credential: string }) => {
    const supabase = createClient()
    const { error } = await supabase.auth.signInWithIdToken({
      provider: 'google',
      token: credential,
    })
    if (error) {
      setError(error.message)
    } else {
      router.push('/dashboard')
    }
  }, [router, setError])

  const onGSILoad = useCallback(() => {
    if (!buttonContainerRef.current) return
    window.google.accounts.id.initialize({
      client_id: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID!,
      callback: handleCredential,
    })
    window.google.accounts.id.renderButton(buttonContainerRef.current, {
      theme: 'outline',
      size: 'large',
      text: 'signin_with',
      shape: 'rectangular',
    })
  }, [handleCredential])

  useEffect(() => {
    if (window.google?.accounts?.id) {
      onGSILoad()
    }
  }, [onGSILoad])

  return (
    <div className="flex flex-col items-center gap-6 w-full max-w-sm">
      <div className="text-center">
        <h1 className="text-2xl font-bold tracking-tight">
          <span className="bg-[linear-gradient(90deg,var(--bright-aqua),var(--electric-sky))] bg-clip-text text-transparent">
            Fastbreak
          </span>{' '}
          Event Portal
        </h1>
      </div>
      <Card className="w-full">
      <CardHeader>
        <CardTitle>Sign in</CardTitle>
        <CardDescription>Use your Google account to continue.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {error && (
          <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        )}
        <Script
          src="https://accounts.google.com/gsi/client"
          onLoad={onGSILoad}
          strategy="afterInteractive"
        />
        <div ref={buttonContainerRef} className="flex justify-center" />
      </CardContent>
    </Card>
    </div>
  )
}
