import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { AppError, isBlockedError, isAppError, api } from '@/lib/api'

// Mock global fetch
const mockFetch = vi.fn()
vi.stubGlobal('fetch', mockFetch)

// Mock process.env
vi.stubEnv('NEXT_PUBLIC_API_BASE_URL', 'http://localhost:3000/api/v1')

describe('AppError', () => {
  it('creates an error with code and statusCode', () => {
    const err = new AppError('NOT_FOUND', 'Tidak ditemukan', 404)
    expect(err.code).toBe('NOT_FOUND')
    expect(err.message).toBe('Tidak ditemukan')
    expect(err.statusCode).toBe(404)
    expect(err.isBlocked).toBe(false)
    expect(err).toBeInstanceOf(Error)
  })

  it('sets isBlocked = true for ACCOUNT_BLOCKED code', () => {
    const err = new AppError('ACCOUNT_BLOCKED', 'Akunmu diblokir', 403)
    expect(err.isBlocked).toBe(true)
  })
})

describe('isBlockedError', () => {
  it('returns true for AppError with isBlocked', () => {
    const err = new AppError('ACCOUNT_BLOCKED', 'blocked', 403)
    expect(isBlockedError(err)).toBe(true)
  })

  it('returns false for regular AppError', () => {
    const err = new AppError('FORBIDDEN', 'forbidden', 403)
    expect(isBlockedError(err)).toBe(false)
  })

  it('returns false for non-AppError', () => {
    expect(isBlockedError(new Error('generic'))).toBe(false)
    expect(isBlockedError('string')).toBe(false)
    expect(isBlockedError(null)).toBe(false)
  })
})

describe('isAppError', () => {
  it('returns true for AppError instances', () => {
    expect(isAppError(new AppError('ERR', 'msg', 400))).toBe(true)
  })

  it('returns false for regular errors', () => {
    expect(isAppError(new Error('regular'))).toBe(false)
  })
})

describe('api.get', () => {
  beforeEach(() => {
    mockFetch.mockReset()
  })

  it('sends GET request with credentials: include', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ data: { id: '1', title: 'Test' } }),
    })

    await api.get('/stories')

    expect(mockFetch).toHaveBeenCalledOnce()
    const [, options] = mockFetch.mock.calls[0] as [string, RequestInit]
    expect(options.credentials).toBe('include')
    expect(options.method).toBe('GET')
  })

  it('constructs URL with base URL', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ data: [] }),
    })

    await api.get('/stories')

    const [url] = mockFetch.mock.calls[0] as [string, RequestInit]
    expect(url).toContain('http://localhost:3000/api/v1/stories')
  })

  it('appends query params to URL', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ data: [] }),
    })

    await api.get('/stories', { cursor: 'abc123', limit: 10 })

    const [url] = mockFetch.mock.calls[0] as [string, RequestInit]
    expect(url).toContain('cursor=abc123')
    expect(url).toContain('limit=10')
  })

  it('omits undefined params', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ data: [] }),
    })

    await api.get('/stories', { cursor: undefined, limit: 10 })

    const [url] = mockFetch.mock.calls[0] as [string, RequestInit]
    expect(url).not.toContain('cursor')
    expect(url).toContain('limit=10')
  })

  it('throws AppError on non-2xx response', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 404,
      json: async () => ({ code: 'NOT_FOUND', message: 'Cerita tidak ditemukan' }),
    })

    await expect(api.get('/stories/invalid')).rejects.toThrow(AppError)
  })

  it('throws AppError with correct code and message', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 404,
      json: async () => ({ code: 'NOT_FOUND', message: 'Cerita tidak ditemukan' }),
    })

    const err = await api.get('/stories/invalid').catch((e: unknown) => e)
    expect(err).toBeInstanceOf(AppError)
    expect((err as AppError).code).toBe('NOT_FOUND')
    expect((err as AppError).statusCode).toBe(404)
  })

  it('throws AppError with ACCOUNT_BLOCKED code', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 403,
      json: async () => ({ code: 'ACCOUNT_BLOCKED', message: 'Akunmu diblokir' }),
    })

    let caught: unknown
    try {
      await api.get('/me')
    } catch (err) {
      caught = err
    }

    expect(caught).toBeInstanceOf(AppError)
    expect(isBlockedError(caught)).toBe(true)
    expect((caught as AppError).statusCode).toBe(403)
  })

  it('returns typed data from response', async () => {
    const mockData = { id: '1', title: 'Cerita Test' }
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ data: mockData, meta: { next_cursor: 'cursor123' } }),
    })

    const result = await api.get<typeof mockData>('/stories/1')
    expect(result.data).toEqual(mockData)
    expect(result.meta?.next_cursor).toBe('cursor123')
  })
})

describe('api.post', () => {
  beforeEach(() => {
    mockFetch.mockReset()
  })

  it('sends POST request with JSON body and credentials', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ data: { id: 'new-id' } }),
    })

    const body = { title: 'New Story', rating: 5 }
    await api.post('/stories', body)

    const [, options] = mockFetch.mock.calls[0] as [string, RequestInit]
    expect(options.method).toBe('POST')
    expect(options.credentials).toBe('include')
    expect(options.body).toBe(JSON.stringify(body))
  })
})

describe('slow response detection', () => {
  beforeEach(() => {
    mockFetch.mockReset()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('dispatches buku:slow-response event when request takes > 3s', async () => {
    // Create a fetch that resolves after timer advance
    let resolveFetch!: (value: Response) => void
    mockFetch.mockReturnValueOnce(
      new Promise<Response>((resolve) => {
        resolveFetch = resolve
      })
    )

    const eventSpy = vi.fn()
    if (typeof window !== 'undefined') {
      window.addEventListener('buku:slow-response', eventSpy)
    }

    const fetchPromise = api.get('/slow-endpoint')

    // Advance timer past threshold
    vi.advanceTimersByTime(3001)

    // Resolve the fetch
    resolveFetch({
      ok: true,
      json: async () => ({ data: {} }),
    } as Response)

    await fetchPromise

    if (typeof window !== 'undefined') {
      expect(eventSpy).toHaveBeenCalledOnce()
      window.removeEventListener('buku:slow-response', eventSpy)
    }
  })
})

describe('auto-retry on network error (GET only)', () => {
  beforeEach(() => {
    mockFetch.mockReset()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('retries up to 3 times on network failure before throwing', async () => {
    // All 3 attempts fail with TypeError (network error)
    mockFetch
      .mockRejectedValueOnce(new TypeError('Network request failed'))
      .mockRejectedValueOnce(new TypeError('Network request failed'))
      .mockRejectedValueOnce(new TypeError('Network request failed'))

    const fetchPromise = api.get('/unstable').catch((e: unknown) => e)

    // Advance through retry delays: 500ms, 1000ms
    vi.advanceTimersByTime(500)
    await Promise.resolve()
    vi.advanceTimersByTime(1000)
    await Promise.resolve()
    vi.advanceTimersByTime(2000)
    await Promise.resolve()

    const err = await fetchPromise
    expect(mockFetch).toHaveBeenCalledTimes(3)
    expect(err).toBeInstanceOf(TypeError)
  })

  it('succeeds on second attempt after first network failure', async () => {
    mockFetch
      .mockRejectedValueOnce(new TypeError('Network request failed'))
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ data: { id: '1' } }),
      })

    const fetchPromise = api.get('/flaky')

    // Advance through first retry delay (500ms)
    vi.advanceTimersByTime(500)
    await Promise.resolve()

    const result = await fetchPromise
    expect(mockFetch).toHaveBeenCalledTimes(2)
    expect(result.data).toEqual({ id: '1' })
  })

  it('does NOT retry POST requests on network failure', async () => {
    mockFetch.mockRejectedValueOnce(new TypeError('Network request failed'))

    await expect(api.post('/stories', { title: 'test' })).rejects.toThrow(TypeError)
    expect(mockFetch).toHaveBeenCalledTimes(1)
  })

  it('does NOT retry on 4xx client errors', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 404,
      json: async () => ({ code: 'NOT_FOUND', message: 'Not found' }),
    })

    await expect(api.get('/stories/missing')).rejects.toThrow(AppError)
    expect(mockFetch).toHaveBeenCalledTimes(1)
  })
})
