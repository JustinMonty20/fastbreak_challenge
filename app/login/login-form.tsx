'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Script from 'next/script'
import { Loader2 } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { signInWithGoogleIdToken } from '@/app/auth/actions'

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
  const [isSigningIn, setIsSigningIn] = useState(false)

  const handleCredential = useCallback(async ({ credential }: { credential: string }) => {
    setError(null)
    setIsSigningIn(true)
    const result = await signInWithGoogleIdToken(credential)
    if (!result.success) {
      setError(result.error)
      setIsSigningIn(false)
      return
    }

    router.push('/dashboard')
  }, [router])

  useEffect(() => {
    router.prefetch('/dashboard')
  }, [router])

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
        <CardDescription>Choose a sign-in method to continue to Fastbreak Event Portal.</CardDescription>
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
        {isSigningIn ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-md border bg-muted/40 px-4 py-5 text-center">
            <Loader2 className="size-5 animate-spin text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Signing you in...</p>
          </div>
        ) : (
          <div ref={buttonContainerRef} className="flex min-h-10 justify-center" />
        )}
      </CardContent>
    </Card>
    </div>
  )
}
