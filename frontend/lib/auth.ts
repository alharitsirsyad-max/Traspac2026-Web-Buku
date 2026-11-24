/**
 * lib/auth.ts — Auth helpers for redirect and error detection
 *
 * Requirements: 4.1, 4.7
 */

import { isBlockedError as _isBlockedError } from '@/lib/api'

export { isBlockedError } from '@/lib/api'

/**
 * Redirects to /masuk with an optional `next` query param.
 * Req 4.1: redirectToLogin(next) → /masuk?next=<encoded-url>
 */
export function redirectToLogin(next?: string): void {
  if (typeof window === 'undefined') return

  if (next) {
    window.location.href = `/masuk?next=${encodeURIComponent(next)}`
  } else {
    window.location.href = '/masuk'
  }
}

/**
 * Reads the `next` query param from the current URL.
 * Returns null if not present or if running server-side.
 */
export function getNextParam(): string | null {
  if (typeof window === 'undefined') return null

  const params = new URLSearchParams(window.location.search)
  return params.get('next')
}

/**
 * Redirects to the `next` param URL after successful login,
 * or falls back to `/` if no `next` param exists.
 * Req 3.6: redirect to next or /
 */
export function redirectAfterLogin(): void {
  if (typeof window === 'undefined') return

  const next = getNextParam()
  window.location.href = next ?? '/'
}
