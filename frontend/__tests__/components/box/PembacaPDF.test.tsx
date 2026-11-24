import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, act } from '@testing-library/react'
import PembacaPDF from '@/components/box/PembacaPDF'
import api from '@/lib/api'

vi.mock('@/lib/api')

const mockApi = vi.mocked(api)

function makeReadResponse(offsetSeconds = 600) {
  const expiresAt = new Date(Date.now() + offsetSeconds * 1000).toISOString()
  return {
    data: {
      presigned_url: 'https://cdn.example.com/story.pdf?token=abc',
      expires_at: expiresAt,
    },
  }
}

// Helper: click "Baca cerita" and wait for async resolution
async function clickRead() {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: /baca cerita/i }))
  })
}

// ---------------------------------------------------------------------------
// Initial state — no timers needed
// ---------------------------------------------------------------------------

describe('PembacaPDF — initial state', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders "Baca cerita" button', () => {
    render(<PembacaPDF publicId="abc123" />)
    expect(screen.getByRole('button', { name: /baca cerita/i })).toBeInTheDocument()
  })

  it('does not render iframe before button click', () => {
    render(<PembacaPDF publicId="abc123" />)
    expect(screen.queryByTitle('Pembaca PDF')).not.toBeInTheDocument()
  })

  it('does NOT call GET /read on mount (Property 2 — view count only on click)', () => {
    mockApi.get = vi.fn()
    render(<PembacaPDF publicId="abc123" />)
    expect(mockApi.get).not.toHaveBeenCalled()
  })
})

// ---------------------------------------------------------------------------
// Click interactions — use fake timers so setInterval does not leak
// ---------------------------------------------------------------------------

describe('PembacaPDF — after clicking "Baca cerita"', () => {
  beforeEach(() => {
    // Full fake timers so setInterval doesn't leak into next test
    vi.useFakeTimers()
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('calls GET /stories/:publicId/read on click', async () => {
    mockApi.get = vi.fn().mockResolvedValue(makeReadResponse())
    render(<PembacaPDF publicId="abc123" />)
    await clickRead()
    expect(mockApi.get).toHaveBeenCalledWith('/stories/abc123/read')
  })

  it('renders iframe with presigned_url after fetch', async () => {
    mockApi.get = vi.fn().mockResolvedValue(makeReadResponse())
    render(<PembacaPDF publicId="abc123" />)
    await clickRead()
    const iframe = screen.getByTitle('Pembaca PDF')
    expect(iframe).toHaveAttribute('src', 'https://cdn.example.com/story.pdf?token=abc')
  })

  it('shows "Layar penuh" button when viewing', async () => {
    mockApi.get = vi.fn().mockResolvedValue(makeReadResponse())
    render(<PembacaPDF publicId="abc123" />)
    await clickRead()
    expect(screen.getByRole('button', { name: /layar penuh/i })).toBeInTheDocument()
  })

  it('shows "Buka di tab baru" button when viewing', async () => {
    mockApi.get = vi.fn().mockResolvedValue(makeReadResponse())
    render(<PembacaPDF publicId="abc123" />)
    await clickRead()
    expect(screen.getByRole('button', { name: /buka di tab baru/i })).toBeInTheDocument()
  })

  it('"Buka di tab baru" opens presigned URL in a new tab', async () => {
    const openSpy = vi.spyOn(window, 'open').mockReturnValue(null)
    mockApi.get = vi.fn().mockResolvedValue(makeReadResponse())
    render(<PembacaPDF publicId="abc123" />)
    await clickRead()
    fireEvent.click(screen.getByRole('button', { name: /buka di tab baru/i }))
    expect(openSpy).toHaveBeenCalledWith('https://cdn.example.com/story.pdf?token=abc', '_blank')
    openSpy.mockRestore()
  })

  it('shows countdown display when viewing', async () => {
    mockApi.get = vi.fn().mockResolvedValue(makeReadResponse(600))
    render(<PembacaPDF publicId="abc123" />)
    await clickRead()
    expect(screen.getByTestId('countdown')).toBeInTheDocument()
  })

  it('shows error state when API throws', async () => {
    mockApi.get = vi.fn().mockRejectedValue(new Error('Gagal memuat PDF.'))
    render(<PembacaPDF publicId="abc123" />)
    await clickRead()
    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(screen.getByText(/gagal memuat pdf/i)).toBeInTheDocument()
  })

  it('shows "Coba lagi" button in error state', async () => {
    mockApi.get = vi.fn().mockRejectedValue(new Error('Network error'))
    render(<PembacaPDF publicId="abc123" />)
    await clickRead()
    expect(screen.getByRole('button', { name: /coba lagi/i })).toBeInTheDocument()
  })

  it('"Coba lagi" retries the fetch and shows iframe', async () => {
    mockApi.get = vi.fn()
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValue(makeReadResponse())
    render(<PembacaPDF publicId="abc123" />)
    await clickRead()
    // Should be in error state
    expect(screen.getByRole('button', { name: /coba lagi/i })).toBeInTheDocument()
    // Retry
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /coba lagi/i }))
    })
    expect(screen.getByTitle('Pembaca PDF')).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// Auto-refresh via countdown — fake timers essential (including Date)
// ---------------------------------------------------------------------------

describe('PembacaPDF — auto-refresh when expiry < 60s', () => {
  beforeEach(() => {
    // Full fake timers including Date so Date.now() advances with the clock
    vi.useFakeTimers()
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('calls API again when countdown drops below 60 seconds', async () => {
    // expiresAt = fakeNow + 65s; after 7 fake-clock seconds: 58s remain → refresh
    mockApi.get = vi.fn()
      .mockResolvedValueOnce(makeReadResponse(65))
      .mockResolvedValue(makeReadResponse(600))

    render(<PembacaPDF publicId="abc123" />)
    await clickRead()

    // Advance clock 7 seconds so countdown goes from ~65s to ~58s (< 60)
    // Each setInterval tick at 1000ms calls fetchReadUrl when secs < 60
    await act(async () => {
      vi.advanceTimersByTime(7000)
    })

    // Initial click + 1 auto-refresh
    expect(mockApi.get).toHaveBeenCalledTimes(2)
  })
})

// ---------------------------------------------------------------------------
// Auto-refresh via iframe error
// NOTE: React's onError on <iframe> does not bubble and cannot be triggered
// via fireEvent in jsdom. The auto-refresh behavior is covered via the
// countdown test above. Here we verify the component exposes the error state.
// ---------------------------------------------------------------------------

describe('PembacaPDF — error state recovery', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('"Coba lagi" in error state calls GET /read and shows iframe', async () => {
    mockApi.get = vi.fn()
      .mockRejectedValueOnce(new Error('load failed'))
      .mockResolvedValue(makeReadResponse(600))

    render(<PembacaPDF publicId="abc123" />)
    await clickRead()

    // First click fails → error state
    expect(screen.getByRole('alert')).toBeInTheDocument()

    // Retry via "Coba lagi"
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /coba lagi/i }))
    })

    expect(mockApi.get).toHaveBeenCalledTimes(2)
    expect(screen.getByTitle('Pembaca PDF')).toBeInTheDocument()
  })
})
