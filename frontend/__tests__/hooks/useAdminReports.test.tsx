/**
 * Tests for hooks/useAdminReports.ts
 * Requirements: 16.11–16.12
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import type { AdminReport } from '@/types/api'

// ─── Mocks ────────────────────────────────────────────────────────────────────

vi.mock('swr', () => ({ default: vi.fn() }))

vi.mock('@/lib/api', () => ({
  api: { get: vi.fn() },
  AppError: class AppError extends Error {
    code: string
    statusCode: number
    constructor(code: string, message: string, statusCode: number) {
      super(message)
      this.name = 'AppError'
      this.code = code
      this.statusCode = statusCode
    }
  },
}))

import useSWR from 'swr'
import { api } from '@/lib/api'
import { useAdminReports } from '@/hooks/useAdminReports'

const mockUseSWR = vi.mocked(useSWR)
const mockMutate = vi.fn()

// ─── Fixtures ─────────────────────────────────────────────────────────────────

const makeReport = (overrides: Partial<AdminReport> = {}): AdminReport => ({
  id: 'report-1',
  reporter_id: 'user-1',
  target_type: 'story',
  target_id: 'story-1',
  reasons: ['spam'],
  note: null,
  status: 'pending',
  created_at: '2024-03-01T00:00:00.000Z',
  updated_at: '2024-03-01T00:00:00.000Z',
  reporter: { display_name: 'Alice' },
  target_story: null,
  target_message: null,
  target_author: { display_name: 'Bob', email: 'bob@example.com', id: 'user-2' },
  status_history: [],
  ...overrides,
})

const reportA = makeReport({ id: 'report-1', status: 'pending' })
const reportB = makeReport({ id: 'report-2', status: 'processing', target_type: 'message' })

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('useAdminReports', () => {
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

    const { result } = renderHook(() => useAdminReports())

    expect(result.current.isLoading).toBe(true)
    expect(result.current.reports).toEqual([])
  })

  it('returns reports on successful fetch', () => {
    mockUseSWR.mockReturnValue({
      data: { reports: [reportA, reportB], nextCursor: null },
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useAdminReports())

    expect(result.current.reports).toHaveLength(2)
    expect(result.current.reports[0].id).toBe('report-1')
    expect(result.current.isLoading).toBe(false)
  })

  it('exposes hasMore=true when nextCursor is set', () => {
    mockUseSWR.mockReturnValue({
      data: { reports: [reportA], nextCursor: 'cursor-abc' },
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useAdminReports())

    expect(result.current.hasMore).toBe(true)
    expect(result.current.nextCursor).toBe('cursor-abc')
  })

  it('exposes hasMore=false when nextCursor is null', () => {
    mockUseSWR.mockReturnValue({
      data: { reports: [reportA], nextCursor: null },
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useAdminReports())

    expect(result.current.hasMore).toBe(false)
  })

  it('returns error when fetch fails', () => {
    const fetchError = new Error('Network error')

    mockUseSWR.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: fetchError,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useAdminReports())

    expect(result.current.error).toBe(fetchError)
    expect(result.current.reports).toEqual([])
  })

  it('exposes the mutate function', () => {
    mockUseSWR.mockReturnValue({
      data: { reports: [], nextCursor: null },
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useAdminReports())

    expect(result.current.mutate).toBe(mockMutate)
  })

  it('loadMore does nothing when no nextCursor', () => {
    mockUseSWR.mockReturnValue({
      data: { reports: [reportA], nextCursor: null },
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useAdminReports())

    act(() => {
      result.current.loadMore()
    })

    expect(vi.mocked(api.get)).not.toHaveBeenCalled()
  })

  it('loadMore appends reports when nextCursor is present', async () => {
    mockUseSWR.mockReturnValue({
      data: { reports: [reportA], nextCursor: 'cursor-1' },
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    vi.mocked(api.get).mockResolvedValueOnce({
      data: [reportB],
      meta: { next_cursor: null },
    })

    const { result } = renderHook(() => useAdminReports())

    await act(async () => {
      result.current.loadMore()
      await vi.mocked(api.get).mock.results[0]?.value
    })

    expect(vi.mocked(api.get)).toHaveBeenCalledWith(
      '/admin/reports',
      expect.objectContaining({ cursor: 'cursor-1' }),
    )
  })

  it('passes status and target_type filters to SWR key', () => {
    mockUseSWR.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    renderHook(() => useAdminReports({ status: 'pending', target_type: 'story' }))

    const [key] = mockUseSWR.mock.calls[0]
    const parsed = JSON.parse(key as string)
    expect(parsed.status).toBe('pending')
    expect(parsed.target_type).toBe('story')
  })
})

describe('useAdminReports fetcher', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('fetcher calls GET /admin/reports and maps response', async () => {
    vi.mocked(api.get).mockResolvedValueOnce({
      data: [reportA],
      meta: { next_cursor: 'next-1' },
    })

    let capturedFetcher: ((key: string) => Promise<{ reports: AdminReport[]; nextCursor: string | null }>) | null = null

    mockUseSWR.mockImplementation((_key, fetcher) => {
      capturedFetcher = fetcher as typeof capturedFetcher
      return {
        data: undefined,
        isLoading: false,
        error: undefined,
        mutate: mockMutate,
      } as ReturnType<typeof useSWR>
    })

    renderHook(() => useAdminReports({ status: 'pending' }))

    expect(capturedFetcher).not.toBeNull()
    const result = await capturedFetcher!(
      JSON.stringify({ status: 'pending', target_type: '', limit: 20 }),
    )

    expect(result.reports).toEqual([reportA])
    expect(result.nextCursor).toBe('next-1')
    expect(vi.mocked(api.get)).toHaveBeenCalledWith(
      '/admin/reports',
      expect.objectContaining({ status: 'pending' }),
    )
  })

  it('fetcher returns nextCursor=null when meta is absent', async () => {
    vi.mocked(api.get).mockResolvedValueOnce({ data: [reportA] })

    let capturedFetcher: ((key: string) => Promise<{ reports: AdminReport[]; nextCursor: string | null }>) | null = null

    mockUseSWR.mockImplementation((_key, fetcher) => {
      capturedFetcher = fetcher as typeof capturedFetcher
      return {
        data: undefined,
        isLoading: false,
        error: undefined,
        mutate: mockMutate,
      } as ReturnType<typeof useSWR>
    })

    renderHook(() => useAdminReports())

    const result = await capturedFetcher!(
      JSON.stringify({ status: '', target_type: '', limit: 20 }),
    )
    expect(result.nextCursor).toBeNull()
  })
})
