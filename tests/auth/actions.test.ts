import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createClient } from '@/utils/supabase/server'
import { signInWithGoogleIdToken, signOut } from '@/app/auth/actions'
import { createSupabaseError } from '@/tests/support/supabase-mocks'

vi.mock('@/utils/supabase/server', () => ({
  createClient: vi.fn(),
}))

function setupSupabase({
  signOutError = null,
  signInError = null,
}: {
  signOutError?: ReturnType<typeof createSupabaseError> | null
  signInError?: ReturnType<typeof createSupabaseError> | null
} = {}) {
  const signOutMock = vi.fn().mockResolvedValue({ error: signOutError })
  const signInWithIdTokenMock = vi.fn().mockResolvedValue({ error: signInError })
  const client = {
    auth: {
      signOut: signOutMock,
      signInWithIdToken: signInWithIdTokenMock,
    },
  }

  vi.mocked(createClient).mockResolvedValue(client as never)
  return { signOutMock, signInWithIdTokenMock }
}

describe('auth actions', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns a 400 result when google credential is missing', async () => {
    const result = await signInWithGoogleIdToken('')

    expect(result).toEqual({
      success: false,
      error: 'Missing Google credential',
      status: 400,
    })
    expect(createClient).not.toHaveBeenCalled()
  })

  it('returns success when google sign-in succeeds', async () => {
    const { signInWithIdTokenMock } = setupSupabase()

    const result = await signInWithGoogleIdToken('token-123')

    expect(result).toEqual({
      success: true,
      data: { signedIn: true },
    })
    expect(signInWithIdTokenMock).toHaveBeenCalledWith({
      provider: 'google',
      token: 'token-123',
    })
  })

  it('returns a 401 result when google sign-in fails', async () => {
    setupSupabase({ signInError: createSupabaseError('invalid google token') })

    const result = await signInWithGoogleIdToken('token-123')

    expect(result).toEqual({
      success: false,
      error: 'invalid google token',
      status: 401,
    })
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
    setupSupabase({ signOutError: createSupabaseError('sign out failed') })

    const result = await signOut()

    expect(result).toEqual({
      success: false,
      error: 'sign out failed',
      status: 500,
    })
  })
})
