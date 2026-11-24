/**
 * Tests for hooks/useMyIdentity.ts
 * Validates: Requirements 9.1
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook } from '@testing-library/react'
import type { MyIdentity } from '@/types/api'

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
import { useMyIdentity } from '@/hooks/useMyIdentity'

const mockUseSWR = vi.mocked(useSWR)
const mockMutate = vi.fn()

const mockIdentity: MyIdentity = {
  has_review: true,
  is_anonymous: false,
  anon_number: null,
}

const mockAnonIdentity: MyIdentity = {
  has_review: true,
  is_anonymous: true,
  anon_number: 3,
}

describe('useMyIdentity', () => {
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

    const { result } = renderHook(() => useMyIdentity('abc123'))

    expect(result.current.isLoading).toBe(true)
    expect(result.current.identity).toBeNull()
    expect(result.current.error).toBeUndefined()
  })

  it('returns identity data on successful fetch', () => {
    mockUseSWR.mockReturnValue({
      data: mockIdentity,
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useMyIdentity('abc123'))

    expect(result.current.identity).toEqual(mockIdentity)
    expect(result.current.isLoading).toBe(false)
    expect(result.current.error).toBeUndefined()
  })

  it('returns anonymous identity data correctly', () => {
    mockUseSWR.mockReturnValue({
      data: mockAnonIdentity,
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useMyIdentity('abc123'))

    expect(result.current.identity).toEqual(mockAnonIdentity)
    expect(result.current.identity?.is_anonymous).toBe(true)
    expect(result.current.identity?.anon_number).toBe(3)
  })

  it('returns null identity when publicId is null', () => {
    mockUseSWR.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useMyIdentity(null))

    expect(result.current.identity).toBeNull()
    expect(result.current.isLoading).toBe(false)
  })

  it('returns null identity when publicId is undefined', () => {
    mockUseSWR.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useMyIdentity(undefined))

    expect(result.current.identity).toBeNull()
  })

  it('returns error when fetch fails', () => {
    const fetchError = new AppError('FORBIDDEN', 'Not allowed', 403)

    mockUseSWR.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: fetchError,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useMyIdentity('abc123'))

    expect(result.current.identity).toBeNull()
    expect(result.current.error).toBe(fetchError)
  })

  it('calls SWR with correct key /stories/{publicId}/my-identity', () => {
    mockUseSWR.mockReturnValue({
      data: null,
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    renderHook(() => useMyIdentity('abc123'))

    expect(mockUseSWR).toHaveBeenCalledWith(
      '/stories/abc123/my-identity',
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

    renderHook(() => useMyIdentity(null))

    expect(mockUseSWR).toHaveBeenCalledWith(
      null,
      expect.any(Function),
      expect.objectContaining({ revalidateOnFocus: false })
    )
  })

  it('exposes the mutate function from SWR', () => {
    mockUseSWR.mockReturnValue({
      data: mockIdentity,
      isLoading: false,
      error: undefined,
      mutate: mockMutate,
    } as ReturnType<typeof useSWR>)

    const { result } = renderHook(() => useMyIdentity('abc123'))

    expect(result.current.mutate).toBe(mockMutate)
  })
})

describe('useMyIdentity fetcher', () => {
  it('fetcher returns identity data on success', async () => {
    vi.mocked(api.get).mockResolvedValueOnce({ data: mockIdentity })

    let capturedFetcher: ((key: string) => Promise<MyIdentity>) | null = null
    mockUseSWR.mockImplementation((key, fetcher) => {
      capturedFetcher = fetcher as (key: string) => Promise<MyIdentity>
      return { data: mockIdentity, isLoading: false, error: undefined, mutate: mockMutate } as ReturnType<typeof useSWR>
    })

    renderHook(() => useMyIdentity('abc123'))

    expect(capturedFetcher).not.toBeNull()
    const result = await capturedFetcher!('/stories/abc123/my-identity')
    expect(result).toEqual(mockIdentity)
  })

  it('fetcher re-throws errors', async () => {
    const serverError = new AppError('SERVER_ERROR', 'Internal error', 500)
    vi.mocked(api.get).mockRejectedValueOnce(serverError)

    let capturedFetcher: ((key: string) => Promise<MyIdentity>) | null = null
    mockUseSWR.mockImplementation((key, fetcher) => {
      capturedFetcher = fetcher as (key: string) => Promise<MyIdentity>
      return { data: undefined, isLoading: false, error: serverError, mutate: mockMutate } as ReturnType<typeof useSWR>
    })

    renderHook(() => useMyIdentity('abc123'))

    expect(capturedFetcher).not.toBeNull()
    await expect(capturedFetcher!('/stories/abc123/my-identity')).rejects.toThrow('Internal error')
  })
})
