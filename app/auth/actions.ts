'use server'

import { createClient } from '@/utils/supabase/server'
import { ActionError, withActionHandler } from '@/lib/actions/helpers'
import type { ActionResult } from '@/lib/actions/helpers'

export async function signInWithGoogleIdToken(
  credential: string
): Promise<ActionResult<{ signedIn: true }>> {
  return withActionHandler(async () => {
    if (credential.trim().length === 0) {
      throw new ActionError('Missing Google credential', 400)
    }

    const supabase = await createClient()
    const { error } = await supabase.auth.signInWithIdToken({
      provider: 'google',
      token: credential,
    })
    if (error) throw new ActionError(error.message, 401)

    return { signedIn: true }
  })
}

export async function signOut(): Promise<ActionResult<{ signedOut: true }>> {
  return withActionHandler(async () => {
    const supabase = await createClient()
    const { error } = await supabase.auth.signOut()
    if (error) throw new ActionError(error.message, 500)

    return { signedOut: true }
  })
}
