import { ApiError } from '../api/client'

/**
 * Human-readable message for an error, mapping known API error codes.
 * Returns a translation key; run it through `t` to display.
 */
export function describeApiError(error: Error | null | undefined): string {
  if (!error) return ''
  if (error instanceof ApiError) {
    if (error.kind === 'network') return 'errors.network'
    if (error.kind === 'auth') {
      return error.code === 40 ? 'errors.auth' : 'errors.apiKeyRevoked'
    }
    if (error.code === 70) return 'errors.notFound'
    if (error.code === 50) return 'errors.forbidden'
  }
  return 'common.error'
}