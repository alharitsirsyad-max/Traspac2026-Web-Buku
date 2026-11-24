/**
 * Tests for hooks/useAdminUserDetail.ts
 * Requirements: 16.4–16.7
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, waitFor, act } from '@testing-library/react'
import type { AdminUserDetail, Sanction } from '@/types/api'

// ── Mocks ──────────────────────────────────────────────────────────────────────

vi.mock('swr', () => ({
  default: vi.fn(),
}))

vi.mock('@/lib/api', () => ({
  api: {
    get: vi.fn(),
    delete: vi.fn(),
  },
}))

import useSWR from 'swr'
import { api } from '@/lib/api'
import { useAdminUserDetail } from '@/hooks/useAdminUserDetail'

const mockUseSWR = vi.mocked(useSWR)
const mockMutate = vi.fn()
const mockApiGet = vi.mocked(api.get)
const mockApiDelete = vi.mocked(api.delete)

// ── Fixtures ───────────────────────────────────────────────────────────────────

const mockSanction: Sanction = {
  id: 'sanction-1',
  user_id: 'user-1',
  admin_id: 'admin-1',
  type: 'temporary',
  reason: 'Spam berulang',
  warning_sent_at: '2024-01-01T10:00:00Z',
  effective_at: '2024-01-01T10:30:00Z',
  expires_at: '2024-01-02T10:30:00Z',
  revoked_at: null,
  created_at: '2024-01-01T10:00:00Z',
}

const mockUser: AdminUserDetail = {
  id: 'user-1',
  email: 'user@example.com',
  display_name: 'Test User',
  bio: 'Bio singkat',
  avatar_url: null,
  role: 'user',
  created_at: '2024-01-01T00:00:00Z',
  story_count: 3,
  active_sanction: mockSanction,
  sanctions: [mockSanction],
  stories: [],
}

// ── Tests ──────────────────────────────────────────────────────────────────────

describe('useAdminUserDetail', () => {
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

    const { result } = renderHook(() => useAdminUserDetail('user-1'))

    expect(result.current.isLoading).toBe(true)
    expect(result.current.user).toBeNull()
    expect(result.current.error).toBeUndefined()
  })

  it('returns user data when SWR resolves', () => {
    mockUseSWR.mockReturnValue({
      data: mockUser,
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useAdminUserDetail('user-1'))

    expect(result.current.user).toEqual(mockUser)
    expect(result.current.isLoading).toBe(false)
    expect(result.current.error).toBeUndefined()
  })

  it('returns null user on error', () => {
    const error = new Error('Network error')

    mockUseSWR.mockReturnValue({
      data: undefined,
      isLoading: false,
      error,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useAdminUserDetail('user-1'))

    expect(result.current.user).toBeNull()
    expect(result.current.error).toBe(error)
  })

  it('uses null SWR key when userId is empty', () => {
    mockUseSWR.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    renderHook(() => useAdminUserDetail(''))

    // SWR should be called with null key (disables fetch)
    expect(mockUseSWR).toHaveBeenCalledWith(
      null,
      expect.any(Function),
      expect.any(Object)
    )
  })

  it('uses stable cache key based on userId', () => {
    mockUseSWR.mockReturnValue({
      data: mockUser,
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    renderHook(() => useAdminUserDetail('user-abc'))

    expect(mockUseSWR).toHaveBeenCalledWith(
      'admin-user-user-abc',
      expect.any(Function),
      expect.any(Object)
    )
  })

  describe('revokeSanction', () => {
    it('calls DELETE /admin/sanctions/:id then mutates', async () => {
      mockApiDelete.mockResolvedValue({ data: {} })

      mockUseSWR.mockReturnValue({
        data: mockUser,
        isLoading: false,
        error: undefined,
        mutate: mockMutate,
      } as ReturnType<typeof useSWR>)

      const { result } = renderHook(() => useAdminUserDetail('user-1'))

      await act(async () => {
        await result.current.revokeSanction('sanction-1')
      })

      expect(mockApiDelete).toHaveBeenCalledWith('/admin/sanctions/sanction-1')
      expect(mockMutate).toHaveBeenCalled()
    })

    it('propagates error when DELETE fails', async () => {
      const error = new Error('Forbidden')
      mockApiDelete.mockRejectedValue(error)

      mockUseSWR.mockReturnValue({
        data: mockUser,
        isLoading: false,
        error: undefined,
        mutate: mockMutate,
      } as ReturnType<typeof useSWR>)

      const { result } = renderHook(() => useAdminUserDetail('user-1'))

      await expect(
        act(async () => {
          await result.current.revokeSanction('sanction-1')
        })
      ).rejects.toThrow('Forbidden')

      // mutate should NOT be called after a failed delete
      expect(mockMutate).not.toHaveBeenCalled()
    })
  })
})
