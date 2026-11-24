/**
 * lib/api.ts — Fetch wrapper untuk semua request ke backend Buku API
 *
 * Fitur:
 * - Base URL dari NEXT_PUBLIC_API_BASE_URL
 * - credentials: 'include' pada semua request (cookie session)
 * - Error handling: parse { code, message } dari backend
 * - ACCOUNT_BLOCKED (403 + code ACCOUNT_BLOCKED) → AppError dengan isBlocked: true
 * - Slow response detection: > 3 detik → emit event 'buku:slow-response'
 * - Auto-retry ×3 untuk network error (eksponensial: 500ms, 1000ms, 2000ms)
 * - Typed generic response: { data: T, meta?: { next_cursor?: string | null } }
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:3000/api/v1'
const SLOW_RESPONSE_THRESHOLD_MS = 3000
const MAX_RETRIES = 3
const RETRY_BASE_MS = 500

export class AppError extends Error {
  code: string
  statusCode: number
  isBlocked: boolean

  constructor(code: string, message: string, statusCode: number) {
    super(message)
    this.name = 'AppError'
    this.code = code
    this.statusCode = statusCode
    this.isBlocked = code === 'ACCOUNT_BLOCKED'
  }
}

export function isBlockedError(err: unknown): err is AppError {
  return err instanceof AppError && err.isBlocked
}

export function isAppError(err: unknown): err is AppError {
  return err instanceof AppError
}

export interface ApiMeta {
  next_cursor?: string | null
  total?: number
}

export interface ApiResponse<T> {
  data: T
  meta?: ApiMeta
}

type QueryParams = Record<string, string | number | boolean | undefined | null>

function buildUrl(path: string, params?: QueryParams): string {
  const url = new URL(
    path.startsWith('http') ? path : `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`
  )

  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null) {
        url.searchParams.set(key, String(value))
      }
    }
  }

  return url.toString()
}

// Event emitter for slow response (browser-safe)
function emitSlowResponse(path: string): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('buku:slow-response', { detail: { path } }))
  }
}

/** Returns true if the error is a network/timeout failure worth retrying. */
function isRetryableError(err: unknown): boolean {
  // Network errors (fetch throws TypeError) or 5xx responses with no code
  if (err instanceof TypeError) return true
  if (err instanceof AppError) {
    // Don't retry auth errors or business logic errors
    return err.statusCode >= 500
  }
  return false
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function attemptFetch(url: string, fetchOptions: RequestInit): Promise<Response> {
  return fetch(url, {
    ...fetchOptions,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...fetchOptions.headers,
    },
  })
}

async function apiFetch<T>(
  path: string,
  options?: RequestInit & { params?: QueryParams }
): Promise<ApiResponse<T>> {
  const { params, ...fetchOptions } = options ?? {}
  const url = buildUrl(path, params)

  // Only GET requests are retried automatically; mutations are not.
  const method = (fetchOptions.method ?? 'GET').toUpperCase()
  const shouldRetry = method === 'GET'
  const maxAttempts = shouldRetry ? MAX_RETRIES : 1

  let lastError: unknown

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    let slowResponseTimer: ReturnType<typeof setTimeout> | null = null

    // Emit slow-response event on first attempt only (avoid spam on retries)
    if (attempt === 1) {
      slowResponseTimer = setTimeout(() => {
        emitSlowResponse(path)
      }, SLOW_RESPONSE_THRESHOLD_MS)
    }

    let response: Response | null = null

    try {
      response = await attemptFetch(url, fetchOptions)
    } catch (networkErr) {
      lastError = networkErr
    } finally {
      if (slowResponseTimer !== null) {
        clearTimeout(slowResponseTimer)
        slowResponseTimer = null
      }
    }

    if (response === null) {
      // Network-level failure
      if (attempt < maxAttempts) {
        await delay(RETRY_BASE_MS * attempt)
        continue
      }
      throw lastError
    }

    if (!response.ok) {
      let code = 'UNKNOWN_ERROR'
      let message = 'Ada yang tidak beres. Coba lagi sebentar lagi.'

      try {
        const errorBody = await response.json() as { code?: string; message?: string }
        if (errorBody.code) code = errorBody.code
        if (errorBody.message) message = errorBody.message
      } catch {
        // ignore parse error
      }

      const appError = new AppError(code, message, response.status)

      if (isRetryableError(appError) && attempt < maxAttempts) {
        lastError = appError
        await delay(RETRY_BASE_MS * attempt)
        continue
      }

      throw appError
    }

    const body = await response.json() as ApiResponse<T>
    return body
  }

  // Should not reach here, but satisfies TypeScript
  throw lastError
}

// Convenience methods
export const api = {
  get<T>(path: string, params?: QueryParams): Promise<ApiResponse<T>> {
    return apiFetch<T>(path, { method: 'GET', params })
  },

  post<T>(path: string, body?: unknown): Promise<ApiResponse<T>> {
    return apiFetch<T>(path, {
      method: 'POST',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  },

  patch<T>(path: string, body?: unknown): Promise<ApiResponse<T>> {
    return apiFetch<T>(path, {
      method: 'PATCH',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  },

  put<T>(path: string, body?: unknown, options?: RequestInit): Promise<ApiResponse<T>> {
    return apiFetch<T>(path, {
      method: 'PUT',
      body: body !== undefined ? JSON.stringify(body) : undefined,
      ...options,
    })
  },

  delete<T>(path: string): Promise<ApiResponse<T>> {
    return apiFetch<T>(path, { method: 'DELETE' })
  },
}

export default api
