/**
 * Tests for hooks/useMessages.ts
 * Requirements: 11.1–11.7
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'
import type { Message } from '@/types/api'

// Mock lib/api
vi.mock('@/lib/api', () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
  },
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
  isAppError: (err: unknown) => err instanceof Error && (err as { code?: string }).code !== undefined,
}))

import { api } from '@/lib/api'
import { useMessages } from '@/hooks/useMessages'

const mockApi = vi.mocked(api)

function makeMessage(overrides: Partial<Message> = {}): Message {
  return {
    id: 'msg-1',
    story_id: 'story-1',
    user_id: 'user-1',
    parent_id: null,
    body: 'Pesan bagus',
    is_anonymous: false,
    is_author_reply: false,
    user: { display_name: 'User Satu', avatar_url: null },
    status: 'active',
    created_at: '2024-01-01T00:00:00Z',
    ...overrides,
  }
}

describe('useMessages — initial load', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('starts with isLoading=true', () => {
    // Hang the promise so it stays loading
    mockApi.get.mockReturnValue(new Promise(() => {}))
    const { result } = renderHook(() => useMessages('abc123'))
    expect(result.current.isLoading).toBe(true)
    expect(result.current.messages).toEqual([])
  })

  it('returns messages on successful fetch', async () => {
    const msg = makeMessage()
    mockApi.get.mockResolvedValueOnce({ data: [msg], meta: { next_cursor: null } })

    const { result } = renderHook(() => useMessages('abc123'))

    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.messages).toEqual([msg])
    expect(result.current.hasMore).toBe(false)
  })

  it('sets hasMore=true when next_cursor is returned', async () => {
    const msg = makeMessage()
    mockApi.get.mockResolvedValueOnce({
      data: [msg],
      meta: { next_cursor: 'cursor123' },
    })

    const { result } = renderHook(() => useMessages('abc123'))

    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.hasMore).toBe(true)
    expect(result.current.nextCursor).toBe('cursor123')
  })

  it('sets error on failed fetch', async () => {
    const fetchError = new Error('Network error')
    mockApi.get.mockRejectedValueOnce(fetchError)

    const { result } = renderHook(() => useMessages('abc123'))

    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.error).toBe(fetchError)
    expect(result.current.messages).toEqual([])
  })

  it('calls GET /stories/:publicId/messages with limit', async () => {
    mockApi.get.mockResolvedValueOnce({ data: [], meta: { next_cursor: null } })

    renderHook(() => useMessages('abc123'))

    await waitFor(() => {
      expect(mockApi.get).toHaveBeenCalledWith('/stories/abc123/messages', expect.objectContaining({ limit: expect.any(Number) }))
    })
  })
})

describe('useMessages — loadMore', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('appends messages when loadMore is called', async () => {
    const msg1 = makeMessage({ id: 'msg-1' })
    const msg2 = makeMessage({ id: 'msg-2' })

    mockApi.get
      .mockResolvedValueOnce({ data: [msg1], meta: { next_cursor: 'cursor123' } })
      .mockResolvedValueOnce({ data: [msg2], meta: { next_cursor: null } })

    const { result } = renderHook(() => useMessages('abc123'))

    await waitFor(() => expect(result.current.isLoading).toBe(false))

    await act(async () => {
      result.current.loadMore()
    })

    await waitFor(() => expect(result.current.isLoadingMore).toBe(false))
    expect(result.current.messages).toEqual([msg1, msg2])
    expect(result.current.hasMore).toBe(false)
  })

  it('does nothing when hasMore is false', async () => {
    mockApi.get.mockResolvedValueOnce({ data: [], meta: { next_cursor: null } })
    const { result } = renderHook(() => useMessages('abc123'))

    await waitFor(() => expect(result.current.isLoading).toBe(false))

    const callCountBefore = mockApi.get.mock.calls.length

    act(() => {
      result.current.loadMore()
    })

    expect(mockApi.get.mock.calls.length).toBe(callCountBefore)
  })
})

describe('useMessages — markRead', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('calls POST /stories/:publicId/messages/read', async () => {
    mockApi.get.mockResolvedValueOnce({ data: [], meta: { next_cursor: null } })
    mockApi.post.mockResolvedValueOnce({ data: null })

    const { result } = renderHook(() => useMessages('abc123'))
    await waitFor(() => expect(result.current.isLoading).toBe(false))

    await act(async () => {
      await result.current.markRead()
    })

    expect(mockApi.post).toHaveBeenCalledWith('/stories/abc123/messages/read')
  })
})
