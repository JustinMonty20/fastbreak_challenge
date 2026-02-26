export type ActionResult<T> =
  | { success: true; data: T }
  | { success: false; error: string; status: number }

/** Throw this inside any withActionHandler callback to return a typed HTTP error. */
export class ActionError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message)
    this.name = 'ActionError'
  }
}

export async function withActionHandler<T>(
  fn: () => Promise<T>
): Promise<ActionResult<T>> {
  try {
    const data = await fn()
    return { success: true, data }
  } catch (err) {
    if (err instanceof ActionError) {
      return { success: false, error: err.message, status: err.status }
    }
    const message = err instanceof Error ? err.message : 'Unexpected error'
    return { success: false, error: message, status: 500 }
  }
}
