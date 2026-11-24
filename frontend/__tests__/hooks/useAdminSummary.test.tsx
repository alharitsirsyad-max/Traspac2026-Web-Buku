/**
 * Tests for hooks/useAdminSummary.ts
 * Requirements: 16.2
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook } from '@testing-library/react'
import type { AdminSummary } from '@/types/api'

// ─── Mocks ───────────────────────────────────────────────────────────────────

vi.mock('swr', () => ({
  default: vi.fn(),
}))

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
import { useAdminSummary } from '@/hooks/useAdminSummary'

const mockUseSWR = vi.mocked(useSWR)
const mockMutate = vi.fn()

const mockSummary: AdminSummary = {
  pending_reports: 5,
  processing_reports: 2,
  blocked_users: 1,
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('useAdminSummary', () => {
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

    const { result } = renderHook(() => useAdminSummary())

    expect(result.current.isLoading).toBe(true)
    expect(result.current.summary).toBeNull()
    expect(result.current.error).toBeUndefined()
  })

  it('returns summary data on successful fetch', () => {
    mockUseSWR.mockReturnValue({
      data: mockSummary,
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useAdminSummary())

    expect(result.current.summary).toEqual(mockSummary)
    expect(result.current.isLoading).toBe(false)
    expect(result.current.error).toBeUndefined()
  })

  it('returns summary: null when data is undefined', () => {
    mockUseSWR.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useAdminSummary())

    expect(result.current.summary).toBeNull()
  })

  it('returns error when fetch fails', () => {
    const fetchError = new AppError('FORBIDDEN', 'Akses ditolak', 403)

    mockUseSWR.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: fetchError,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useAdminSummary())

    expect(result.current.summary).toBeNull()
    expect(result.current.error).toBe(fetchError)
  })

  it('exposes the mutate function from SWR', () => {
    mockUseSWR.mockReturnValue({
      data: mockSummary,
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useAdminSummary())

    expect(result.current.mutate).toBe(mockMutate)
  })

  it('calls SWR with key /admin/summary', () => {
    mockUseSWR.mockReturnValue({
      data: null,
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    renderHook(() => useAdminSummary())

    expect(mockUseSWR).toHaveBeenCalledWith(
      '/admin/summary',
      expect.any(Function),
      expect.objectContaining({ revalidateOnFocus: false }),
    )
  })
})

describe('useAdminSummary fetcher', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('fetcher returns summary data on success', async () => {
    vi.mocked(api.get).mockResolvedValueOnce({ data: mockSummary })

    let capturedFetcher: (() => Promise<AdminSummary>) | null = null
    mockUseSWR.mockImplementation((_key, fetcher) => {
      capturedFetcher = fetcher as () => Promise<AdminSummary>
      return {
        data: mockSummary,
        isLoading: false,
        error: undefined,
        mutate: mockMutate,
      } as ReturnType<typeof useSWR>
    })

    renderHook(() => useAdminSummary())

    expect(capturedFetcher).not.toBeNull()
    const result = await capturedFetcher!()
    expect(result).toEqual(mockSummary)
    expect(vi.mocked(api.get)).toHaveBeenCalledWith('/admin/summary')
  })

  it('fetcher propagates API errors', async () => {
    const serverError = new AppError('SERVER_ERROR', 'Internal error', 500)
    vi.mocked(api.get).mockRejectedValueOnce(serverError)

    let capturedFetcher: (() => Promise<AdminSummary>) | null = null
    mockUseSWR.mockImplementation((_key, fetcher) => {
      capturedFetcher = fetcher as () => Promise<AdminSummary>
      return {
        data: undefined,
        isLoading: false,
        error: serverError,
        mutate: mockMutate,
      } as ReturnType<typeof useSWR>
    })

    renderHook(() => useAdminSummary())

    expect(capturedFetcher).not.toBeNull()
    await expect(capturedFetcher!()).rejects.toThrow('Internal error')
  })
})
