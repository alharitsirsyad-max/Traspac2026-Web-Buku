/**
 * Tests for hooks/useDashboard.ts
 * Validates: Requirements 13.1
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook } from '@testing-library/react'
import type { Dashboard } from '@/types/api'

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
import { useDashboard } from '@/hooks/useDashboard'

const mockUseSWR = vi.mocked(useSWR)
const mockMutate = vi.fn()

const mockDashboard: Dashboard = {
  stats: {
    total_readers: 42,
    weighted_avg_rating: 4.2,
    unread_message_count: 3,
  },
  stories: [],
}

describe('useDashboard', () => {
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

    const { result } = renderHook(() => useDashboard())

    expect(result.current.isLoading).toBe(true)
    expect(result.current.dashboard).toBeNull()
    expect(result.current.error).toBeUndefined()
  })

  it('returns dashboard data on successful fetch', () => {
    mockUseSWR.mockReturnValue({
      data: mockDashboard,
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useDashboard())

    expect(result.current.dashboard).toEqual(mockDashboard)
    expect(result.current.isLoading).toBe(false)
    expect(result.current.error).toBeUndefined()
  })

  it('returns dashboard: null when SWR returns null (401 handled in fetcher)', () => {
    mockUseSWR.mockReturnValue({
      data: null,
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useDashboard())

    expect(result.current.dashboard).toBeNull()
    expect(result.current.isLoading).toBe(false)
    expect(result.current.error).toBeUndefined()
  })

  it('returns error when fetch throws a non-401 error', () => {
    const fetchError = new AppError('SERVER_ERROR', 'Internal error', 500)

    mockUseSWR.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: fetchError,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useDashboard())

    expect(result.current.dashboard).toBeNull()
    expect(result.current.error).toBe(fetchError)
  })

  it('exposes the mutate function from SWR', () => {
    mockUseSWR.mockReturnValue({
      data: mockDashboard,
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useDashboard())

    expect(result.current.mutate).toBe(mockMutate)
  })

  it('calls SWR with key /me/dashboard', () => {
    mockUseSWR.mockReturnValue({
      data: null,
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    renderHook(() => useDashboard())

    expect(mockUseSWR).toHaveBeenCalledWith(
      '/me/dashboard',
      expect.any(Function),
      expect.objectContaining({ revalidateOnFocus: false })
    )
  })

  it('returns dashboard with populated stories list', () => {
    const dashboardWithStories: Dashboard = {
      ...mockDashboard,
      stories: [
        {
          id: 'story-1',
          public_id: 'abc123',
          title: 'Cerita Pertama',
          is_anonymous: false,
          author_id: 'user-1',
          author: { display_name: 'Penulis Satu', avatar_url: null },
          age_rating: { id: 1, label: 'Semua Umur' },
          genres: [{ id: 1, name: 'Romansa' }],
          stats: {
            view_count: 100,
            rating_sum: 45,
            rating_count: 10,
            message_count: 5,
            avg_rating: 4.5,
          },
          status: 'active',
          created_at: '2024-01-01T00:00:00Z',
          unread_message_count: 2,
        },
      ],
    }

    mockUseSWR.mockReturnValue({
      data: dashboardWithStories,
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useDashboard())

    expect(result.current.dashboard?.stories).toHaveLength(1)
    expect(result.current.dashboard?.stories[0].unread_message_count).toBe(2)
    expect(result.current.dashboard?.stats.total_readers).toBe(42)
  })
})

describe('useDashboard fetcher — 401 handling', () => {
  it('fetcher returns null when API throws 401', async () => {
    const unauthorizedError = new AppError('UNAUTHORIZED', 'Not authenticated', 401)
    vi.mocked(api.get).mockRejectedValueOnce(unauthorizedError)

    let capturedFetcher: (() => Promise<Dashboard | null>) | null = null
    mockUseSWR.mockImplementation((key, fetcher) => {
      capturedFetcher = fetcher as () => Promise<Dashboard | null>
      return { data: null, isLoading: false, error: undefined, mutate: mockMutate } as ReturnType<typeof useSWR>
    })

    renderHook(() => useDashboard())

    expect(capturedFetcher).not.toBeNull()
    const result = await capturedFetcher!()
    expect(result).toBeNull()
  })

  it('fetcher re-throws non-401 errors', async () => {
    const serverError = new AppError('SERVER_ERROR', 'Internal error', 500)
    vi.mocked(api.get).mockRejectedValueOnce(serverError)

    let capturedFetcher: (() => Promise<Dashboard | null>) | null = null
    mockUseSWR.mockImplementation((key, fetcher) => {
      capturedFetcher = fetcher as () => Promise<Dashboard | null>
      return { data: null, isLoading: false, error: serverError, mutate: mockMutate } as ReturnType<typeof useSWR>
    })

    renderHook(() => useDashboard())

    expect(capturedFetcher).not.toBeNull()
    await expect(capturedFetcher!()).rejects.toThrow('Internal error')
  })

  it('fetcher returns dashboard data on success', async () => {
    vi.mocked(api.get).mockResolvedValueOnce({ data: mockDashboard })

    let capturedFetcher: (() => Promise<Dashboard | null>) | null = null
    mockUseSWR.mockImplementation((key, fetcher) => {
      capturedFetcher = fetcher as () => Promise<Dashboard | null>
      return { data: mockDashboard, isLoading: false, error: undefined, mutate: mockMutate } as ReturnType<typeof useSWR>
    })

    renderHook(() => useDashboard())

    expect(capturedFetcher).not.toBeNull()
    const result = await capturedFetcher!()
    expect(result).toEqual(mockDashboard)
  })
})
