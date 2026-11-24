/**
 * Tests for hooks/useMyReports.ts
 * Validates: Requirements 13.10
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook } from '@testing-library/react'
import type { Report } from '@/types/api'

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
import { useMyReports } from '@/hooks/useMyReports'

const mockUseSWR = vi.mocked(useSWR)
const mockMutate = vi.fn()

const mockReports: Report[] = [
  {
    id: 'report-1',
    reporter_id: 'user-1',
    target_type: 'story',
    target_id: 'story-1',
    reasons: ['spam'],
    note: null,
    status: 'pending',
    created_at: '2024-01-15T10:00:00Z',
    updated_at: '2024-01-15T10:00:00Z',
  },
  {
    id: 'report-2',
    reporter_id: 'user-1',
    target_type: 'message',
    target_id: 'message-1',
    reasons: ['harassment'],
    note: 'Ini kasar',
    status: 'resolved',
    created_at: '2024-02-20T12:00:00Z',
    updated_at: '2024-02-21T08:00:00Z',
  },
]

describe('useMyReports', () => {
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

    const { result } = renderHook(() => useMyReports())

    expect(result.current.isLoading).toBe(true)
    expect(result.current.reports).toEqual([])
    expect(result.current.error).toBeUndefined()
  })

  it('returns reports on success', () => {
    mockUseSWR.mockReturnValue({
      data: mockReports,
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useMyReports())

    expect(result.current.reports).toEqual(mockReports)
    expect(result.current.isLoading).toBe(false)
    expect(result.current.error).toBeUndefined()
  })

  it('returns [] when SWR returns null (401 handled in fetcher)', () => {
    mockUseSWR.mockReturnValue({
      data: null,
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useMyReports())

    expect(result.current.reports).toEqual([])
    expect(result.current.isLoading).toBe(false)
  })

  it('returns error when fetch throws a non-401 error', () => {
    const fetchError = new AppError('SERVER_ERROR', 'Internal error', 500)

    mockUseSWR.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: fetchError,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useMyReports())

    expect(result.current.reports).toEqual([])
    expect(result.current.error).toBe(fetchError)
  })

  it('calls SWR with key /me/reports', () => {
    mockUseSWR.mockReturnValue({
      data: null,
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    renderHook(() => useMyReports())

    expect(mockUseSWR).toHaveBeenCalledWith(
      '/me/reports',
      expect.any(Function),
      expect.objectContaining({ revalidateOnFocus: false })
    )
  })

  it('exposes the mutate function from SWR', () => {
    mockUseSWR.mockReturnValue({
      data: mockReports,
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useMyReports())

    expect(result.current.mutate).toBe(mockMutate)
  })
})

describe('useMyReports fetcher — 401 handling', () => {
  it('fetcher returns null when API throws 401', async () => {
    const unauthorizedError = new AppError('UNAUTHORIZED', 'Not authenticated', 401)
    vi.mocked(api.get).mockRejectedValueOnce(unauthorizedError)

    let capturedFetcher: (() => Promise<Report[] | null>) | null = null
    mockUseSWR.mockImplementation((key, fetcher) => {
      capturedFetcher = fetcher as () => Promise<Report[] | null>
      return { data: null, isLoading: false, error: undefined, mutate: mockMutate } as ReturnType<typeof useSWR>
    })

    renderHook(() => useMyReports())

    expect(capturedFetcher).not.toBeNull()
    const result = await capturedFetcher!()
    expect(result).toBeNull()
  })

  it('fetcher re-throws non-401 errors', async () => {
    const serverError = new AppError('SERVER_ERROR', 'Internal error', 500)
    vi.mocked(api.get).mockRejectedValueOnce(serverError)

    let capturedFetcher: (() => Promise<Report[] | null>) | null = null
    mockUseSWR.mockImplementation((key, fetcher) => {
      capturedFetcher = fetcher as () => Promise<Report[] | null>
      return { data: null, isLoading: false, error: serverError, mutate: mockMutate } as ReturnType<typeof useSWR>
    })

    renderHook(() => useMyReports())

    expect(capturedFetcher).not.toBeNull()
    await expect(capturedFetcher!()).rejects.toThrow('Internal error')
  })

  it('fetcher returns reports data on success', async () => {
    vi.mocked(api.get).mockResolvedValueOnce({ data: mockReports })

    let capturedFetcher: (() => Promise<Report[] | null>) | null = null
    mockUseSWR.mockImplementation((key, fetcher) => {
      capturedFetcher = fetcher as () => Promise<Report[] | null>
      return { data: mockReports, isLoading: false, error: undefined, mutate: mockMutate } as ReturnType<typeof useSWR>
    })

    renderHook(() => useMyReports())

    expect(capturedFetcher).not.toBeNull()
    const result = await capturedFetcher!()
    expect(result).toEqual(mockReports)
  })
})
