/**
 * Tests for hooks/useAdminUsers.ts
 * Requirements: 16.3–16.4
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import type { AdminUser } from '@/types/api'

// ─── Mocks ────────────────────────────────────────────────────────────────────

vi.mock('swr', () => ({ default: vi.fn() }))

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
import { useAdminUsers } from '@/hooks/useAdminUsers'

const mockUseSWR = vi.mocked(useSWR)
const mockMutate = vi.fn()

// ─── Fixtures ─────────────────────────────────────────────────────────────────

const makeUser = (overrides: Partial<AdminUser> = {}): AdminUser => ({
  id: 'user-1',
  email: 'user@example.com',
  display_name: 'Test User',
  avatar_url: null,
  role: 'user',
  created_at: '2024-01-01T00:00:00.000Z',
  story_count: 3,
  active_sanction: null,
  ...overrides,
})

const userA = makeUser({ id: 'user-1', display_name: 'Alice' })
const userB = makeUser({ id: 'user-2', display_name: 'Bob' })

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('useAdminUsers', () => {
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

    const { result } = renderHook(() => useAdminUsers())

    expect(result.current.isLoading).toBe(true)
    expect(result.current.users).toEqual([])
  })

  it('returns users on successful fetch', () => {
    mockUseSWR.mockReturnValue({
      data: { users: [userA, userB], nextCursor: null },
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useAdminUsers())

    expect(result.current.users).toHaveLength(2)
    expect(result.current.users[0].display_name).toBe('Alice')
    expect(result.current.isLoading).toBe(false)
  })

  it('exposes hasMore=true when nextCursor is set', () => {
    mockUseSWR.mockReturnValue({
      data: { users: [userA], nextCursor: 'cursor-abc' },
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useAdminUsers())

    expect(result.current.hasMore).toBe(true)
    expect(result.current.nextCursor).toBe('cursor-abc')
  })

  it('exposes hasMore=false when nextCursor is null', () => {
    mockUseSWR.mockReturnValue({
      data: { users: [userA], nextCursor: null },
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useAdminUsers())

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

    const { result } = renderHook(() => useAdminUsers())

    expect(result.current.error).toBe(fetchError)
    expect(result.current.users).toEqual([])
  })

  it('exposes the mutate function', () => {
    mockUseSWR.mockReturnValue({
      data: { users: [], nextCursor: null },
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useAdminUsers())

    expect(result.current.mutate).toBe(mockMutate)
  })

  it('loadMore does nothing when no nextCursor', () => {
    mockUseSWR.mockReturnValue({
      data: { users: [userA], nextCursor: null },
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useAdminUsers())

    act(() => {
      result.current.loadMore()
    })

    expect(vi.mocked(api.get)).not.toHaveBeenCalled()
  })

  it('loadMore appends users when nextCursor is present', async () => {
    mockUseSWR.mockReturnValue({
      data: { users: [userA], nextCursor: 'cursor-1' },
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    vi.mocked(api.get).mockResolvedValueOnce({
      data: [userB],
      meta: { next_cursor: null },
    })

    const { result } = renderHook(() => useAdminUsers())

    await act(async () => {
      result.current.loadMore()
      // Allow the promise to resolve
      await vi.mocked(api.get).mock.results[0]?.value
    })

    expect(vi.mocked(api.get)).toHaveBeenCalledWith(
      '/admin/users',
      expect.objectContaining({ cursor: 'cursor-1' }),
    )
  })

  it('passes q, role, status filters to SWR key', () => {
    mockUseSWR.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    renderHook(() => useAdminUsers({ q: 'alice', role: 'admin', status: 'blocked' }))

    const [key] = mockUseSWR.mock.calls[0]
    const parsed = JSON.parse(key as string)
    expect(parsed.q).toBe('alice')
    expect(parsed.role).toBe('admin')
    expect(parsed.status).toBe('blocked')
  })
})

describe('useAdminUsers fetcher', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('fetcher calls GET /admin/users and maps response', async () => {
    vi.mocked(api.get).mockResolvedValueOnce({
      data: [userA],
      meta: { next_cursor: 'next-1' },
    })

    let capturedFetcher: ((key: string) => Promise<{ users: AdminUser[]; nextCursor: string | null }>) | null = null

    mockUseSWR.mockImplementation((_key, fetcher) => {
      capturedFetcher = fetcher as typeof capturedFetcher
      return {
        data: undefined,
        isLoading: false,
        error: undefined,
        mutate: mockMutate,
      } as ReturnType<typeof useSWR>
    })

    renderHook(() => useAdminUsers({ q: 'test' }))

    expect(capturedFetcher).not.toBeNull()
    const result = await capturedFetcher!(JSON.stringify({ q: 'test', role: '', status: '', limit: 20 }))

    expect(result.users).toEqual([userA])
    expect(result.nextCursor).toBe('next-1')
    expect(vi.mocked(api.get)).toHaveBeenCalledWith(
      '/admin/users',
      expect.objectContaining({ q: 'test' }),
    )
  })

  it('fetcher returns nextCursor=null when meta is absent', async () => {
    vi.mocked(api.get).mockResolvedValueOnce({ data: [userA] })

    let capturedFetcher: ((key: string) => Promise<{ users: AdminUser[]; nextCursor: string | null }>) | null = null

    mockUseSWR.mockImplementation((_key, fetcher) => {
      capturedFetcher = fetcher as typeof capturedFetcher
      return {
        data: undefined,
        isLoading: false,
        error: undefined,
        mutate: mockMutate,
      } as ReturnType<typeof useSWR>
    })

    renderHook(() => useAdminUsers())

    const result = await capturedFetcher!(JSON.stringify({ q: '', role: '', status: '', limit: 20 }))
    expect(result.nextCursor).toBeNull()
  })
})
