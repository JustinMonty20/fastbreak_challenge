import { describe, expect, it } from 'vitest'
import { ActionError, withActionHandler } from '@/lib/actions/helpers'

describe('withActionHandler', () => {
  it('returns a success response when callback resolves', async () => {
    const result = await withActionHandler(async () => ({ id: 'evt-1' }))

    expect(result).toEqual({
      success: true,
      data: { id: 'evt-1' },
    })
  })

  it('returns the ActionError message and status', async () => {
    const result = await withActionHandler(async () => {
      throw new ActionError('Not authenticated', 401)
    })

    expect(result).toEqual({
      success: false,
      error: 'Not authenticated',
      status: 401,
    })
  })

  it('maps unknown errors to status 500', async () => {
    const result = await withActionHandler(async () => {
      throw new Error('Unexpected failure')
    })

    expect(result).toEqual({
      success: false,
      error: 'Unexpected failure',
      status: 500,
    })
  })
})
