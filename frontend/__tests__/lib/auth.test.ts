/**
 * Tests for lib/auth.ts
 * Validates: Requirements 4.1
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// We need to mock window.location before importing the module
const mockLocation = {
  href: '',
  search: '',
}

// Mock window.location by configuring it before each test
Object.defineProperty(globalThis, 'window', {
  value: {
    location: mockLocation,
  },
  writable: true,
})

// Import after window mock is set up
import { redirectToLogin, getNextParam, redirectAfterLogin, isBlockedError } from '@/lib/auth'
import { AppError } from '@/lib/api'

describe('redirectToLogin', () => {
  beforeEach(() => {
    mockLocation.href = ''
    mockLocation.search = ''
  })

  it('redirects to /masuk without params when no next provided', () => {
    redirectToLogin()
    expect(mockLocation.href).toBe('/masuk')
  })

  it('redirects to /masuk?next=<encoded-url> when next is provided', () => {
    redirectToLogin('/dashboard')
    expect(mockLocation.href).toBe('/masuk?next=%2Fdashboard')
  })

  it('encodes special characters in the next param', () => {
    redirectToLogin('/cerita/abc?tab=pesan&sort=terbaru')
    expect(mockLocation.href).toBe(
      '/masuk?next=%2Fcerita%2Fabc%3Ftab%3Dpesan%26sort%3Dterbaru'
    )
  })

  it('encodes a URL with spaces', () => {
    redirectToLogin('/search?q=hello world')
    expect(mockLocation.href).toBe('/masuk?next=%2Fsearch%3Fq%3Dhello%20world')
  })
})

describe('getNextParam', () => {
  beforeEach(() => {
    mockLocation.href = ''
    mockLocation.search = ''
  })

  it('returns null when there is no next param', () => {
    mockLocation.search = ''
    expect(getNextParam()).toBeNull()
  })

  it('returns the next param value when present', () => {
    mockLocation.search = '?next=%2Fdashboard'
    expect(getNextParam()).toBe('/dashboard')
  })

  it('returns null when search has other params but no next', () => {
    mockLocation.search = '?foo=bar&baz=qux'
    expect(getNextParam()).toBeNull()
  })

  it('returns the decoded next param value', () => {
    mockLocation.search = '?next=%2Fcerita%2Fabc%3Ftab%3Dpesan'
    expect(getNextParam()).toBe('/cerita/abc?tab=pesan')
  })
})

describe('redirectAfterLogin', () => {
  beforeEach(() => {
    mockLocation.href = ''
    mockLocation.search = ''
  })

  it('redirects to / when no next param exists', () => {
    mockLocation.search = ''
    redirectAfterLogin()
    expect(mockLocation.href).toBe('/')
  })

  it('redirects to the next param URL when present', () => {
    mockLocation.search = '?next=%2Fdashboard'
    redirectAfterLogin()
    expect(mockLocation.href).toBe('/dashboard')
  })

  it('redirects to a deeply nested URL from next param', () => {
    mockLocation.search = '?next=%2Fcerita%2Fabc123'
    redirectAfterLogin()
    expect(mockLocation.href).toBe('/cerita/abc123')
  })
})

describe('isBlockedError', () => {
  it('returns true for an AppError with ACCOUNT_BLOCKED code', () => {
    const err = new AppError('ACCOUNT_BLOCKED', 'Akun diblokir', 403)
    expect(isBlockedError(err)).toBe(true)
  })

  it('returns false for an AppError with a different code', () => {
    const err = new AppError('NOT_FOUND', 'Not found', 404)
    expect(isBlockedError(err)).toBe(false)
  })

  it('returns false for a plain Error', () => {
    const err = new Error('Something went wrong')
    expect(isBlockedError(err)).toBe(false)
  })

  it('returns false for null', () => {
    expect(isBlockedError(null)).toBe(false)
  })

  it('returns false for a plain object', () => {
    expect(isBlockedError({ code: 'ACCOUNT_BLOCKED', isBlocked: true })).toBe(false)
  })

  it('returns false for undefined', () => {
    expect(isBlockedError(undefined)).toBe(false)
  })
})
