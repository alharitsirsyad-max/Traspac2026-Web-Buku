/**
 * Integration-style tests for middleware.ts
 *
 * Validates: Requirements 3.5, 3.7, 3.8
 *
 * Strategy:
 *   - Mock global fetch to simulate /me API responses
 *   - Build mock NextRequest objects using the Next.js NextRequest class
 *   - Assert on the NextResponse returned by the middleware function
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { NextRequest } from 'next/server'

// Mock fetch before importing middleware so the module picks it up
const mockFetch = vi.fn()
vi.stubGlobal('fetch', mockFetch)

// Import after fetch is stubbed
import { middleware } from '@/middleware'

// ─── Helpers ─────────────────────────────────────────────────────────────────

function makeRequest(path: string, cookie = 'session=abc'): NextRequest {
  const url = `http://localhost${path}`
  return new NextRequest(url, {
    headers: { cookie },
  })
}

function mockMeResponse(status: number, body: unknown): void {
  mockFetch.mockResolvedValueOnce({
    status,
    ok: status >= 200 && status < 300,
    json: () => Promise.resolve(body),
  } as unknown as Response)
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('middleware', () => {
  beforeEach(() => {
    mockFetch.mockReset()
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  // ── Req 3.5: unauthenticated → redirect to /masuk?next= ───────────────────
  describe('unauthenticated request (401)', () => {
    it('redirects to /masuk?next=<path> for a simple path', async () => {
      mockMeResponse(401, { code: 'UNAUTHORIZED' })

      const req = makeRequest('/dashboard')
      const res = await middleware(req)

      expect(res.status).toBe(307)
      const location = res.headers.get('location') ?? ''
      expect(location).toContain('/masuk')
      expect(location).toContain('next=%2Fdashboard')
    })

    it('preserves query string in the next param', async () => {
      mockMeResponse(401, { code: 'UNAUTHORIZED' })

      const req = makeRequest('/cerita/abc?tab=pesan')
      const res = await middleware(req)

      expect(res.status).toBe(307)
      const location = res.headers.get('location') ?? ''
      expect(location).toContain('next=')
      expect(decodeURIComponent(location)).toContain('/cerita/abc?tab=pesan')
    })

    it('redirects to /masuk for the root path', async () => {
      mockMeResponse(401, { code: 'UNAUTHORIZED' })

      const req = makeRequest('/')
      const res = await middleware(req)

      expect(res.status).toBe(307)
      expect(res.headers.get('location')).toContain('/masuk')
    })
  })

  // ── Req 3.8: ACCOUNT_BLOCKED → redirect to /diblokir ─────────────────────
  describe('blocked account (403 ACCOUNT_BLOCKED)', () => {
    it('redirects to /diblokir', async () => {
      mockMeResponse(403, { code: 'ACCOUNT_BLOCKED', message: 'Akun diblokir' })

      const req = makeRequest('/dashboard')
      const res = await middleware(req)

      expect(res.status).toBe(307)
      expect(res.headers.get('location')).toContain('/diblokir')
    })

    it('redirects to /diblokir even when accessing /admin', async () => {
      mockMeResponse(403, { code: 'ACCOUNT_BLOCKED', message: 'Akun diblokir' })

      const req = makeRequest('/admin/laporan')
      const res = await middleware(req)

      expect(res.status).toBe(307)
      expect(res.headers.get('location')).toContain('/diblokir')
    })
  })

  // ── Req 3.7: role 'user' accessing /admin/** → 403 ───────────────────────
  describe('role user accessing /admin routes', () => {
    it('returns 403 when user role tries to access /admin', async () => {
      mockMeResponse(200, { data: { id: '1', role: 'user' } })

      const req = makeRequest('/admin')
      const res = await middleware(req)

      expect(res.status).toBe(403)
    })

    it('returns 403 when user role tries to access /admin/laporan', async () => {
      mockMeResponse(200, { data: { id: '1', role: 'user' } })

      const req = makeRequest('/admin/laporan')
      const res = await middleware(req)

      expect(res.status).toBe(403)
    })

    it('returns 403 when user role tries to access /admin/pengguna/123', async () => {
      mockMeResponse(200, { data: { id: '1', role: 'user' } })

      const req = makeRequest('/admin/pengguna/123')
      const res = await middleware(req)

      expect(res.status).toBe(403)
    })
  })

  // ── Admin accessing /admin → passes through ───────────────────────────────
  describe('admin role accessing /admin routes', () => {
    it('passes through when admin accesses /admin', async () => {
      mockMeResponse(200, { data: { id: '1', role: 'admin' } })

      const req = makeRequest('/admin')
      const res = await middleware(req)

      // NextResponse.next() has status 200
      expect(res.status).toBe(200)
    })

    it('passes through when admin accesses /admin/laporan', async () => {
      mockMeResponse(200, { data: { id: '1', role: 'admin' } })

      const req = makeRequest('/admin/laporan')
      const res = await middleware(req)

      expect(res.status).toBe(200)
    })
  })

  // ── Authenticated user accessing non-admin routes → passes through ────────
  describe('authenticated user accessing allowed routes', () => {
    it('passes through when user accesses /', async () => {
      mockMeResponse(200, { data: { id: '1', role: 'user' } })

      const req = makeRequest('/')
      const res = await middleware(req)

      expect(res.status).toBe(200)
    })

    it('passes through when user accesses /dashboard', async () => {
      mockMeResponse(200, { data: { id: '1', role: 'user' } })

      const req = makeRequest('/dashboard')
      const res = await middleware(req)

      expect(res.status).toBe(200)
    })

    it('passes through when user accesses /cerita/abc123', async () => {
      mockMeResponse(200, { data: { id: '1', role: 'user' } })

      const req = makeRequest('/cerita/abc123')
      const res = await middleware(req)

      expect(res.status).toBe(200)
    })

    it('passes through when admin accesses /', async () => {
      mockMeResponse(200, { data: { id: '1', role: 'admin' } })

      const req = makeRequest('/')
      const res = await middleware(req)

      expect(res.status).toBe(200)
    })
  })

  // ── Network error → passes through ───────────────────────────────────────
  describe('network error on /me fetch', () => {
    it('passes through when fetch throws a network error', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'))

      const req = makeRequest('/dashboard')
      const res = await middleware(req)

      expect(res.status).toBe(200)
    })
  })

  // ── Forwards cookie header ─────────────────────────────────────────────────
  describe('cookie forwarding', () => {
    it('forwards the cookie header to the /me request', async () => {
      mockMeResponse(200, { data: { id: '1', role: 'user' } })

      const req = makeRequest('/dashboard', 'session=mysecrettoken')
      await middleware(req)

      expect(mockFetch).toHaveBeenCalledOnce()
      const [, fetchOptions] = mockFetch.mock.calls[0] as [string, RequestInit]
      const headers = fetchOptions.headers as Record<string, string>
      expect(headers['cookie']).toBe('session=mysecrettoken')
    })
  })

  // ── 403 without ACCOUNT_BLOCKED code → passes through ────────────────────
  describe('403 response without ACCOUNT_BLOCKED', () => {
    it('passes through on a generic 403', async () => {
      mockMeResponse(403, { code: 'FORBIDDEN', message: 'Access denied' })

      const req = makeRequest('/dashboard')
      const res = await middleware(req)

      expect(res.status).toBe(200)
    })
  })
})
