/**
 * Tests for hooks/useMe.ts
 * Validates: Requirements 4.7
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import type { Me } from '@/types/api'

// Mock swr
vi.mock('swr', () => ({
  default: vi.fn(),
}))

// Mock lib/api
vi.mock('@/lib/api', () => ({
  api: { get: vi.fn() },
  AppError: class AppError extends Error {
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
  },
}))

import useSWR from 'swr'
import { api, AppError } from '@/lib/api'
import { useMe } from '@/hooks/useMe'

const mockUseSWR = vi.mocked(useSWR)
const mockMutate = vi.fn()

const mockMe: Me = {
  id: 'user-1',
  email: 'user@example.com',
  display_name: 'Test User',
  bio: 'Hello',
  avatar_url: null,
  role: 'user',
  pending_sanction: undefined,
}

describe('useMe', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns isLoading=true while fetching', () => {
    mockUseSWR.mockReturnValue({
      data: undefined,
      isLoading: true,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useMe())

    expect(result.current.isLoading).toBe(true)
    expect(result.current.me).toBeNull()
    expect(result.current.hasPendingSanction).toBe(false)
  })

  it('returns me data on successful fetch', () => {
    mockUseSWR.mockReturnValue({
      data: mockMe,
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useMe())

    expect(result.current.me).toEqual(mockMe)
    expect(result.current.isLoading).toBe(false)
    expect(result.current.error).toBeUndefined()
    expect(result.current.hasPendingSanction).toBe(false)
  })

  it('returns me: null and no error when SWR returns null (401 handled in fetcher)', () => {
    mockUseSWR.mockReturnValue({
      data: null,
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useMe())

    expect(result.current.me).toBeNull()
    expect(result.current.isLoading).toBe(false)
    expect(result.current.error).toBeUndefined()
    expect(result.current.hasPendingSanction).toBe(false)
  })

  it('returns error when fetch throws a non-401 error', () => {
    const fetchError = new AppError('SERVER_ERROR', 'Internal error', 500)

    mockUseSWR.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: fetchError,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useMe())

    expect(result.current.me).toBeNull()
    expect(result.current.error).toBe(fetchError)
    expect(result.current.hasPendingSanction).toBe(false)
  })

  it('hasPendingSanction is true when pending_sanction is set', () => {
    const meWithSanction: Me = {
      ...mockMe,
      pending_sanction: {
        reason: 'Spam',
        effective_at: '2024-12-01T00:00:00Z',
        expires_at: '2024-12-08T00:00:00Z',
        type: 'temporary',
      },
    }

    mockUseSWR.mockReturnValue({
      data: meWithSanction,
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useMe())

    expect(result.current.me).toEqual(meWithSanction)
    expect(result.current.hasPendingSanction).toBe(true)
  })

  it('hasPendingSanction is false when pending_sanction is null', () => {
    const meWithNullSanction: Me = {
      ...mockMe,
      pending_sanction: null,
    }

    mockUseSWR.mockReturnValue({
      data: meWithNullSanction,
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useMe())

    expect(result.current.hasPendingSanction).toBe(false)
  })

  it('hasPendingSanction is false when pending_sanction is undefined', () => {
    const meWithUndefinedSanction: Me = {
      ...mockMe,
      pending_sanction: undefined,
    }

    mockUseSWR.mockReturnValue({
      data: meWithUndefinedSanction,
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useMe())

    expect(result.current.hasPendingSanction).toBe(false)
  })

  it('hasPendingSanction is true for a permanent sanction', () => {
    const meWithPermanentSanction: Me = {
      ...mockMe,
      pending_sanction: {
        reason: 'Pelanggaran berat',
        effective_at: '2024-12-01T00:00:00Z',
        expires_at: null,
        type: 'permanent',
      },
    }

    mockUseSWR.mockReturnValue({
      data: meWithPermanentSanction,
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useMe())

    expect(result.current.hasPendingSanction).toBe(true)
  })

  it('exposes the mutate function from SWR', () => {
    mockUseSWR.mockReturnValue({
      data: mockMe,
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useMe())

    expect(result.current.mutate).toBe(mockMutate)
  })

  it('calls SWR with key /me', () => {
    mockUseSWR.mockReturnValue({
      data: null,
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    renderHook(() => useMe())

    expect(mockUseSWR).toHaveBeenCalledWith(
      '/me',
      expect.any(Function),
      expect.objectContaining({ revalidateOnFocus: false })
    )
  })
})

describe('useMe fetcher — 401 handling', () => {
  /**
   * Tests that the internal fetchMe function (passed as SWR fetcher)
   * returns null for 401 and re-throws other errors.
   */
  it('fetcher returns null when API throws 401', async () => {
    const unauthorizedError = new AppError('UNAUTHORIZED', 'Not authenticated', 401)
    vi.mocked(api.get).mockRejectedValueOnce(unauthorizedError)

    // Capture the fetcher that useMe passes to SWR
    let capturedFetcher: ((key: string) => Promise<Me | null>) | null = null
    mockUseSWR.mockImplementation((key, fetcher) => {
      capturedFetcher = fetcher as (key: string) => Promise<Me | null>
      return { data: null, isLoading: false, error: undefined, mutate: mockMutate } as ReturnType<typeof useSWR>
    })

    renderHook(() => useMe())

    expect(capturedFetcher).not.toBeNull()
    const result = await capturedFetcher!('/me')
    expect(result).toBeNull()
  })

  it('fetcher re-throws non-401 errors', async () => {
    const serverError = new AppError('SERVER_ERROR', 'Internal error', 500)
    vi.mocked(api.get).mockRejectedValueOnce(serverError)

    let capturedFetcher: ((key: string) => Promise<Me | null>) | null = null
    mockUseSWR.mockImplementation((key, fetcher) => {
      capturedFetcher = fetcher as (key: string) => Promise<Me | null>
      return { data: null, isLoading: false, error: serverError, mutate: mockMutate } as ReturnType<typeof useSWR>
    })

    renderHook(() => useMe())

    expect(capturedFetcher).not.toBeNull()
    await expect(capturedFetcher!('/me')).rejects.toThrow('Internal error')
  })

  it('fetcher returns me data on success', async () => {
    vi.mocked(api.get).mockResolvedValueOnce({ data: mockMe })

    let capturedFetcher: ((key: string) => Promise<Me | null>) | null = null
    mockUseSWR.mockImplementation((key, fetcher) => {
      capturedFetcher = fetcher as (key: string) => Promise<Me | null>
      return { data: mockMe, isLoading: false, error: undefined, mutate: mockMutate } as ReturnType<typeof useSWR>
    })

    renderHook(() => useMe())

    expect(capturedFetcher).not.toBeNull()
    const result = await capturedFetcher!('/me')
    expect(result).toEqual(mockMe)
  })
})
