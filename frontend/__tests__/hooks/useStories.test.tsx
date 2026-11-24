/**
 * Tests for hooks/useStories.ts
 * Validates: Requirements 8.1
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'
import type { Story } from '@/types/api'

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
import { api } from '@/lib/api'
import { useStories } from '@/hooks/useStories'

const mockUseSWR = vi.mocked(useSWR)
const mockApiGet = vi.mocked(api.get)

function makeStory(overrides?: Partial<Story>): Story {
  return {
    id: 'story-1',
    public_id: 'pub-1',
    title: 'Test Story',
    is_anonymous: false,
    author_id: 'user-1',
    author: { display_name: 'Author One', avatar_url: null },
    age_rating: { id: 1, label: 'Semua Umur' },
    genres: [{ id: 2, name: 'Fiksi' }],
    stats: { view_count: 10, rating_sum: 40, rating_count: 4, message_count: 2, avg_rating: 10 },
    status: 'active',
    created_at: '2024-01-01T00:00:00Z',
    ...overrides,
  }
}

const story1 = makeStory({ id: 'story-1', public_id: 'pub-1', title: 'Story One' })
const story2 = makeStory({ id: 'story-2', public_id: 'pub-2', title: 'Story Two' })
const story3 = makeStory({ id: 'story-3', public_id: 'pub-3', title: 'Story Three' })

describe('useStories', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns isLoading=true and empty stories while fetching', () => {
    mockUseSWR.mockReturnValue({
      data: undefined,
      isLoading: true,
      error: undefined,
      mutate: vi.fn(),
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useStories())

    expect(result.current.isLoading).toBe(true)
    expect(result.current.stories).toEqual([])
    expect(result.current.nextCursor).toBeNull()
    expect(result.current.hasMore).toBe(false)
    expect(result.current.isLoadingMore).toBe(false)
  })

  it('returns stories and nextCursor from API response', () => {
    mockUseSWR.mockReturnValue({
      data: { stories: [story1, story2], nextCursor: 'cursor-abc' },
      isLoading: false,
      error: undefined,
      mutate: vi.fn(),
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useStories())

    expect(result.current.stories).toEqual([story1, story2])
    expect(result.current.nextCursor).toBe('cursor-abc')
    expect(result.current.isLoading).toBe(false)
    expect(result.current.error).toBeUndefined()
  })

  it('hasMore is true when nextCursor is non-null', () => {
    mockUseSWR.mockReturnValue({
      data: { stories: [story1], nextCursor: 'cursor-xyz' },
      isLoading: false,
      error: undefined,
      mutate: vi.fn(),
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useStories())

    expect(result.current.hasMore).toBe(true)
  })

  it('hasMore is false when nextCursor is null', () => {
    mockUseSWR.mockReturnValue({
      data: { stories: [story1], nextCursor: null },
      isLoading: false,
      error: undefined,
      mutate: vi.fn(),
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useStories())

    expect(result.current.hasMore).toBe(false)
  })

  it('passes through error state', () => {
    const fetchError = new Error('Network error')

    mockUseSWR.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: fetchError,
      mutate: vi.fn(),
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useStories())

    expect(result.current.error).toBe(fetchError)
    expect(result.current.stories).toEqual([])
  })

  it('loadMore() appends stories to the existing list', async () => {
    mockUseSWR.mockReturnValue({
      data: { stories: [story1, story2], nextCursor: 'cursor-page2' },
      isLoading: false,
      error: undefined,
      mutate: vi.fn(),
    } as ReturnType<typeof useSWR>)

    mockApiGet.mockResolvedValueOnce({
      data: [story3],
      meta: { next_cursor: null },
    })

    const { result } = renderHook(() => useStories())

    // Initial stories from SWR
    expect(result.current.stories).toEqual([story1, story2])

    // Trigger loadMore
    await act(async () => {
      result.current.loadMore()
    })

    await waitFor(() => {
      expect(result.current.isLoadingMore).toBe(false)
    })

    expect(result.current.stories).toEqual([story1, story2, story3])
    expect(result.current.nextCursor).toBeNull()
    expect(result.current.hasMore).toBe(false)
  })

  it('isLoadingMore is true while loading more, false after', async () => {
    mockUseSWR.mockReturnValue({
      data: { stories: [story1], nextCursor: 'cursor-page2' },
      isLoading: false,
      error: undefined,
      mutate: vi.fn(),
    } as ReturnType<typeof useSWR>)

    let resolveLoad!: (value: unknown) => void
    const pendingPromise = new Promise((resolve) => {
      resolveLoad = resolve
    })

    mockApiGet.mockReturnValueOnce(pendingPromise as ReturnType<typeof mockApiGet>)

    const { result } = renderHook(() => useStories())

    // Start loadMore — do NOT await yet
    act(() => {
      result.current.loadMore()
    })

    // isLoadingMore should be true while the fetch is pending
    expect(result.current.isLoadingMore).toBe(true)

    // Resolve the fetch
    await act(async () => {
      resolveLoad({ data: [story2], meta: { next_cursor: null } })
      await pendingPromise
    })

    await waitFor(() => {
      expect(result.current.isLoadingMore).toBe(false)
    })
  })

  it('resets stories when filters change', async () => {
    // First render: filters = { genre: 1 }
    mockUseSWR.mockReturnValue({
      data: { stories: [story1, story2], nextCursor: 'cursor-page2' },
      isLoading: false,
      error: undefined,
      mutate: vi.fn(),
    } as ReturnType<typeof useSWR>)

    mockApiGet.mockResolvedValueOnce({
      data: [story3],
      meta: { next_cursor: null },
    })

    const { result, rerender } = renderHook(
      ({ filters }) => useStories(filters),
      { initialProps: { filters: { genre: 1 } } }
    )

    // Load more to accumulate stories
    await act(async () => {
      result.current.loadMore()
    })

    await waitFor(() => {
      expect(result.current.isLoadingMore).toBe(false)
    })

    expect(result.current.stories).toEqual([story1, story2, story3])

    // Now change filters — SWR returns new data for new filter
    mockUseSWR.mockReturnValue({
      data: { stories: [story2], nextCursor: null },
      isLoading: false,
      error: undefined,
      mutate: vi.fn(),
    } as ReturnType<typeof useSWR>)

    // Rerender with different filters
    rerender({ filters: { genre: 2 } })

    await waitFor(() => {
      // Should have reset — only the new SWR data, not accumulated old stories
      expect(result.current.stories).toEqual([story2])
    })

    expect(result.current.nextCursor).toBeNull()
  })

  it('calls API with filter params', () => {
    let capturedFetcher: ((key: string) => Promise<unknown>) | null = null

    mockUseSWR.mockImplementation((key, fetcher) => {
      capturedFetcher = fetcher as (key: string) => Promise<unknown>
      return {
        data: undefined,
        isLoading: false,
        error: undefined,
        mutate: vi.fn(),
      } as ReturnType<typeof useSWR>
    })

    mockApiGet.mockResolvedValueOnce({
      data: [story1],
      meta: { next_cursor: null },
    })

    renderHook(() => useStories({ genre: 3, sort: 'newest', limit: 10 }))

    expect(capturedFetcher).not.toBeNull()
    capturedFetcher!(JSON.stringify({ genre: 3, sort: 'newest', limit: 10 }))

    expect(mockApiGet).toHaveBeenCalledWith('/stories', expect.objectContaining({
      genre: 3,
      sort: 'newest',
      limit: 10,
    }))
  })
})
