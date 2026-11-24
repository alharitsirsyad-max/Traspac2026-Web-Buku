/**
 * Tests for hooks/useAdminReportDetail.ts
 * Requirements: 16.13–16.16
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import type { AdminReport } from '@/types/api'

// ── Mocks ──────────────────────────────────────────────────────────────────────

vi.mock('swr', () => ({
  default: vi.fn(),
}))

vi.mock('@/lib/api', () => ({
  api: {
    get: vi.fn(),
    patch: vi.fn(),
  },
}))

import useSWR from 'swr'
import { api } from '@/lib/api'
import { useAdminReportDetail } from '@/hooks/useAdminReportDetail'

const mockUseSWR = vi.mocked(useSWR)
const mockMutate = vi.fn()
const mockApiPatch = vi.mocked(api.patch)

// ── Fixtures ───────────────────────────────────────────────────────────────────

const mockReport: AdminReport = {
  id: 'report-1',
  reporter_id: 'user-1',
  target_type: 'story',
  target_id: 'story-1',
  reasons: ['spam'],
  note: 'Note from reporter',
  status: 'pending',
  created_at: '2024-03-01T00:00:00Z',
  updated_at: '2024-03-01T00:00:00Z',
  reporter: { display_name: 'Alice' },
  target_story: {
    id: 'story-1',
    public_id: 'pub-1',
    title: 'Cerita Test',
    is_anonymous: false,
    author_id: 'user-2',
    author: { display_name: 'Bob' },
    age_rating: { id: 1, label: 'Semua Umur' },
    genres: [],
    stats: { view_count: 0, rating_sum: 0, rating_count: 0, message_count: 0, avg_rating: null },
    status: 'active',
    created_at: '2024-01-01T00:00:00Z',
  },
  target_message: null,
  target_author: { display_name: 'Bob', email: 'bob@example.com', id: 'user-2' },
  status_history: [],
}

// ── Tests ──────────────────────────────────────────────────────────────────────

describe('useAdminReportDetail', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockMutate.mockResolvedValue(undefined)
  })

  it('returns isLoading=true while fetching', () => {
    mockUseSWR.mockReturnValue({
      data: undefined,
      isLoading: true,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useAdminReportDetail('report-1'))

    expect(result.current.isLoading).toBe(true)
    expect(result.current.report).toBeNull()
  })

  it('returns report data when loaded', () => {
    mockUseSWR.mockReturnValue({
      data: mockReport,
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useAdminReportDetail('report-1'))

    expect(result.current.isLoading).toBe(false)
    expect(result.current.report).toEqual(mockReport)
  })

  it('returns error when fetch fails', () => {
    const fetchError = new Error('Network error')
    mockUseSWR.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: fetchError,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useAdminReportDetail('report-1'))

    expect(result.current.error).toBe(fetchError)
    expect(result.current.report).toBeNull()
  })

  it('updateReportStatus calls PATCH with correct params and mutates', async () => {
    mockUseSWR.mockReturnValue({
      data: mockReport,
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)
    mockApiPatch.mockResolvedValue({ data: {} })

    const { result } = renderHook(() => useAdminReportDetail('report-1'))

    await act(async () => {
      await result.current.updateReportStatus('processing')
    })

    expect(mockApiPatch).toHaveBeenCalledWith('/admin/reports/report-1/status', {
      status: 'processing',
    })
    expect(mockMutate).toHaveBeenCalled()
  })

  it('updateStoryStatus calls PATCH with correct params and mutates', async () => {
    mockUseSWR.mockReturnValue({
      data: mockReport,
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)
    mockApiPatch.mockResolvedValue({ data: {} })

    const { result } = renderHook(() => useAdminReportDetail('report-1'))

    await act(async () => {
      await result.current.updateStoryStatus('story-1', 'hidden')
    })

    expect(mockApiPatch).toHaveBeenCalledWith('/admin/stories/story-1/status', {
      status: 'hidden',
    })
    expect(mockMutate).toHaveBeenCalled()
  })

  it('updateMessageStatus calls PATCH with correct params and mutates', async () => {
    mockUseSWR.mockReturnValue({
      data: mockReport,
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)
    mockApiPatch.mockResolvedValue({ data: {} })

    const { result } = renderHook(() => useAdminReportDetail('report-1'))

    await act(async () => {
      await result.current.updateMessageStatus('msg-1', 'removed')
    })

    expect(mockApiPatch).toHaveBeenCalledWith('/admin/messages/msg-1/status', {
      status: 'removed',
    })
    expect(mockMutate).toHaveBeenCalled()
  })
})
