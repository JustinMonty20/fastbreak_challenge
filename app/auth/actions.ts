'use server'

import { createClient } from '@/utils/supabase/server'
import { ActionError, withActionHandler } from '@/lib/actions/helpers'
import type { ActionResult } from '@/lib/actions/helpers'

export async function signOut(): Promise<ActionResult<{ signedOut: true }>> {
  return withActionHandler(async () => {
    const supabase = await createClient()
    const { error } = await supabase.auth.signOut()
    if (error) throw new ActionError(error.message, 500)

    return { signedOut: true }
  })
}
