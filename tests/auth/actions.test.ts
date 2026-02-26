import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createClient } from '@/utils/supabase/server'
import { signOut } from '@/app/auth/actions'
import { createSupabaseError } from '@/tests/support/supabase-mocks'

vi.mock('@/utils/supabase/server', () => ({
  createClient: vi.fn(),
}))

function setupSupabase(signOutError: ReturnType<typeof createSupabaseError> | null = null) {
  const signOutMock = vi.fn().mockResolvedValue({ error: signOutError })
  const client = {
    auth: {
      signOut: signOutMock,
    },
  }

  vi.mocked(createClient).mockResolvedValue(client as never)
  return { signOutMock }
}

describe('signOut action', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns success when Supabase sign-out succeeds', async () => {
    const { signOutMock } = setupSupabase()

    const result = await signOut()

    expect(result).toEqual({
      success: true,
      data: { signedOut: true },
    })
    expect(signOutMock).toHaveBeenCalledTimes(1)
  })

  it('returns a 500 action result when Supabase sign-out fails', async () => {
    setupSupabase(createSupabaseError('sign out failed'))

    const result = await signOut()

    expect(result).toEqual({
      success: false,
      error: 'sign out failed',
      status: 500,
    })
  })
})
