import { vi } from 'vitest'

export interface SupabaseError {
  message: string
  code?: string
}

export interface SupabaseResponse<T> {
  data: T | null
  error: SupabaseError | null
}

export interface ThenableQuery<T> extends PromiseLike<SupabaseResponse<T>> {
  ilike: ReturnType<typeof vi.fn>
  eq: ReturnType<typeof vi.fn>
  order: ReturnType<typeof vi.fn>
}

export function createThenableQuery<T>(
  response: SupabaseResponse<T>
): ThenableQuery<T> {
  const promise = Promise.resolve(response)
  const query = {
    ilike: vi.fn(() => query),
    eq: vi.fn(() => query),
    order: vi.fn(() => query),
    then: promise.then.bind(promise),
  }

  return query
}

export function createSupabaseError(message: string, code?: string): SupabaseError {
  return code ? { message, code } : { message }
}
