/**
 * Tests for hooks/useNotifications.ts
 * Validates: Requirements 15.1–15.2
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook } from '@testing-library/react'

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
import { useNotifications } from '@/hooks/useNotifications'

const mockUseSWR = vi.mocked(useSWR)
const mockMutate = vi.fn()

describe('useNotifications', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns isLoading=true and unreadCount=0 while fetching', () => {
    mockUseSWR.mockReturnValue({
      data: undefined,
      isLoading: true,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useNotifications())

    expect(result.current.isLoading).toBe(true)
    expect(result.current.unreadCount).toBe(0)
  })

  it('returns correct unreadCount on success', () => {
    mockUseSWR.mockReturnValue({
      data: 7,
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useNotifications())

    expect(result.current.unreadCount).toBe(7)
    expect(result.current.isLoading).toBe(false)
    expect(result.current.error).toBeUndefined()
  })

  it('returns unreadCount=0 when data is undefined', () => {
    mockUseSWR.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useNotifications())

    expect(result.current.unreadCount).toBe(0)
  })

  it('returns error when SWR returns an error', () => {
    const fetchError = new Error('Network error')

    mockUseSWR.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: fetchError,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useNotifications())

    expect(result.current.error).toBe(fetchError)
    expect(result.current.unreadCount).toBe(0)
  })

  it('exposes the mutate function from SWR', () => {
    mockUseSWR.mockReturnValue({
      data: 3,
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useNotifications())

    expect(result.current.mutate).toBe(mockMutate)
  })

  it('calls SWR with key /notifications/unread-count', () => {
    mockUseSWR.mockReturnValue({
      data: 0,
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    renderHook(() => useNotifications())

    expect(mockUseSWR).toHaveBeenCalledWith(
      '/notifications/unread-count',
      expect.any(Function),
      expect.any(Object)
    )
  })

  it('calls SWR with refreshInterval: 45000', () => {
    mockUseSWR.mockReturnValue({
      data: 0,
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    renderHook(() => useNotifications())

    expect(mockUseSWR).toHaveBeenCalledWith(
      expect.any(String),
      expect.any(Function),
      expect.objectContaining({ refreshInterval: 45_000 })
    )
  })

  it('calls SWR with refreshWhenHidden: false (pauses polling on inactive tab)', () => {
    mockUseSWR.mockReturnValue({
      data: 0,
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    renderHook(() => useNotifications())

    expect(mockUseSWR).toHaveBeenCalledWith(
      expect.any(String),
      expect.any(Function),
      expect.objectContaining({ refreshWhenHidden: false })
    )
  })

  it('fetcher calls api.get and returns the unread_count number', async () => {
    vi.mocked(api.get).mockResolvedValueOnce({ data: { unread_count: 12 } })

    let capturedFetcher: (() => Promise<number>) | null = null
    mockUseSWR.mockImplementation((key, fetcher) => {
      capturedFetcher = fetcher as () => Promise<number>
      return { data: 12, isLoading: false, error: undefined, mutate: mockMutate } as ReturnType<typeof useSWR>
    })

    renderHook(() => useNotifications())

    expect(capturedFetcher).not.toBeNull()
    const count = await capturedFetcher!()
    expect(count).toBe(12)
    expect(api.get).toHaveBeenCalledWith('/notifications/unread-count')
  })
})
