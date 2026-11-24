/**
 * Tests for hooks/useStory.ts
 * Validates: Requirements 9.1
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook } from '@testing-library/react'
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
import { api, AppError } from '@/lib/api'
import { useStory } from '@/hooks/useStory'

const mockUseSWR = vi.mocked(useSWR)
const mockMutate = vi.fn()

const mockStory: Story = {
  id: 'story-1',
  public_id: 'abc123',
  title: 'Test Story',
  is_anonymous: false,
  author_id: 'user-1',
  author: { display_name: 'Test Author', avatar_url: null },
  age_rating: { id: 1, label: 'SU' },
  genres: [{ id: 1, name: 'Romance' }],
  stats: {
    view_count: 100,
    rating_sum: 45,
    rating_count: 10,
    message_count: 5,
    avg_rating: 4.5,
  },
  status: 'active',
  created_at: '2024-01-01T00:00:00Z',
}

describe('useStory', () => {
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

    const { result } = renderHook(() => useStory('abc123'))

    expect(result.current.isLoading).toBe(true)
    expect(result.current.story).toBeNull()
    expect(result.current.error).toBeUndefined()
  })

  it('returns story on successful fetch', () => {
    mockUseSWR.mockReturnValue({
      data: mockStory,
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useStory('abc123'))

    expect(result.current.story).toEqual(mockStory)
    expect(result.current.isLoading).toBe(false)
    expect(result.current.error).toBeUndefined()
  })

  it('returns null story and no error when SWR returns null (404 handled in fetcher)', () => {
    mockUseSWR.mockReturnValue({
      data: null,
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useStory('nonexistent'))

    expect(result.current.story).toBeNull()
    expect(result.current.isLoading).toBe(false)
    expect(result.current.error).toBeUndefined()
  })

  it('returns error for non-404 errors', () => {
    const fetchError = new AppError('SERVER_ERROR', 'Internal error', 500)

    mockUseSWR.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: fetchError,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useStory('abc123'))

    expect(result.current.story).toBeNull()
    expect(result.current.error).toBe(fetchError)
  })

  it('calls SWR with key /stories/{publicId}', () => {
    mockUseSWR.mockReturnValue({
      data: null,
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    renderHook(() => useStory('abc123'))

    expect(mockUseSWR).toHaveBeenCalledWith(
      '/stories/abc123',
      expect.any(Function),
      expect.objectContaining({ revalidateOnFocus: false })
    )
  })

  it('passes null as SWR key when publicId is null', () => {
    mockUseSWR.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    renderHook(() => useStory(null))

    expect(mockUseSWR).toHaveBeenCalledWith(
      null,
      expect.any(Function),
      expect.objectContaining({ revalidateOnFocus: false })
    )
  })

  it('passes null as SWR key when publicId is undefined', () => {
    mockUseSWR.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    renderHook(() => useStory(undefined))

    expect(mockUseSWR).toHaveBeenCalledWith(
      null,
      expect.any(Function),
      expect.objectContaining({ revalidateOnFocus: false })
    )
  })

  it('exposes the mutate function from SWR', () => {
    mockUseSWR.mockReturnValue({
      data: mockStory,
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useStory('abc123'))

    expect(result.current.mutate).toBe(mockMutate)
  })
})

describe('useStory fetcher — 404 handling', () => {
  it('fetcher returns null when API throws 404', async () => {
    const notFoundError = new AppError('NOT_FOUND', 'Story not found', 404)
    vi.mocked(api.get).mockRejectedValueOnce(notFoundError)

    let capturedFetcher: ((key: string) => Promise<Story | null>) | null = null
    mockUseSWR.mockImplementation((key, fetcher) => {
      capturedFetcher = fetcher as (key: string) => Promise<Story | null>
      return { data: null, isLoading: false, error: undefined, mutate: mockMutate } as ReturnType<typeof useSWR>
    })

    renderHook(() => useStory('abc123'))

    expect(capturedFetcher).not.toBeNull()
    const result = await capturedFetcher!('/stories/abc123')
    expect(result).toBeNull()
  })

  it('fetcher re-throws non-404 errors', async () => {
    const serverError = new AppError('SERVER_ERROR', 'Internal error', 500)
    vi.mocked(api.get).mockRejectedValueOnce(serverError)

    let capturedFetcher: ((key: string) => Promise<Story | null>) | null = null
    mockUseSWR.mockImplementation((key, fetcher) => {
      capturedFetcher = fetcher as (key: string) => Promise<Story | null>
      return { data: null, isLoading: false, error: serverError, mutate: mockMutate } as ReturnType<typeof useSWR>
    })

    renderHook(() => useStory('abc123'))

    expect(capturedFetcher).not.toBeNull()
    await expect(capturedFetcher!('/stories/abc123')).rejects.toThrow('Internal error')
  })

  it('fetcher returns story data on success', async () => {
    vi.mocked(api.get).mockResolvedValueOnce({ data: mockStory })

    let capturedFetcher: ((key: string) => Promise<Story | null>) | null = null
    mockUseSWR.mockImplementation((key, fetcher) => {
      capturedFetcher = fetcher as (key: string) => Promise<Story | null>
      return { data: mockStory, isLoading: false, error: undefined, mutate: mockMutate } as ReturnType<typeof useSWR>
    })

    renderHook(() => useStory('abc123'))

    expect(capturedFetcher).not.toBeNull()
    const result = await capturedFetcher!('/stories/abc123')
    expect(result).toEqual(mockStory)
  })
})
