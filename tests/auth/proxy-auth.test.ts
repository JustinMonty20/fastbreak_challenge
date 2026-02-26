import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { updateSession } from '@/utils/supabase/proxy'

vi.mock('@supabase/ssr', () => ({
  createServerClient: vi.fn(),
}))

function makeRequest(path: string) {
  return new NextRequest(`http://localhost:3000${path}`)
}

function mockSupabase(user: object | null) {
  vi.mocked(createServerClient).mockReturnValue({
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user } }),
    },
  } as ReturnType<typeof createServerClient>)
}

describe('updateSession', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns 401 JSON for unauthenticated /api/* requests', async () => {
    mockSupabase(null)
    const res = await updateSession(makeRequest('/api/data'))
    expect(res.status).toBe(401)
    const body = await res.json()
    expect(body).toEqual({ error: 'Unauthorized' })
  })

  it('redirects unauthenticated page requests to /login', async () => {
    mockSupabase(null)
    const res = await updateSession(makeRequest('/dashboard'))
    expect(res.status).toBe(307)
    expect(res.headers.get('location')).toBe('http://localhost:3000/login')
  })

  it('passes through authenticated requests', async () => {
    mockSupabase({ id: 'user-123', email: 'test@example.com' })
    const res = await updateSession(makeRequest('/dashboard'))
    expect(res.status).toBe(200)
  })
})
