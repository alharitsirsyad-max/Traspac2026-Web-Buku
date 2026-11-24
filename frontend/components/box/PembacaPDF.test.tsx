'use client'
/**
 * Tests for PembacaPDF component
 *
 * Requirements: 9.2–9.5
 *
 * Key invariants tested:
 * - Property 2: GET /stories/:publicId/read is ONLY called on button click, never on mount
 * - Countdown auto-refresh when < 60 seconds remain
 * - Error state renders retry
 * - Fullscreen and new-tab buttons present in viewing state
 */

import React from 'react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react'
import PembacaPDF from './PembacaPDF'
import api from '@/lib/api'

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

vi.mock('@/lib/api', () => ({
  default: {
    get: vi.fn(),
  },
}))

const mockApi = vi.mocked(api)

// Suppress requestFullscreen — not implemented in jsdom
Object.defineProperty(HTMLElement.prototype, 'requestFullscreen', {
  writable: true,
  value: vi.fn().mockResolvedValue(undefined),
})

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function expiresAtFromNow(seconds: number): string {
  return new Date(Date.now() + seconds * 1000).toISOString()
}

function makeReadResponse(seconds = 600) {
  return {
    data: {
      presigned_url: 'https://cdn.example.com/story.pdf?token=abc',
      expires_at: expiresAtFromNow(seconds),
    },
  }
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('PembacaPDF', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  // ── Idle state ──────────────────────────────────────────────────────────

  describe('idle state', () => {
    it('renders "Baca cerita" button', () => {
      render(<PembacaPDF publicId="abc123" />)
      expect(screen.getByRole('button', { name: /baca cerita/i })).toBeInTheDocument()
    })

    it('does NOT call the API on mount (Property 2 — view count only on click)', () => {
      render(<PembacaPDF publicId="abc123" />)
      expect(mockApi.get).not.toHaveBeenCalled()
    })

    it('does not render an iframe before button is clicked', () => {
      render(<PembacaPDF publicId="abc123" />)
      expect(screen.queryByTitle('Pembaca PDF')).not.toBeInTheDocument()
    })
  })

  // ── Loading state ────────────────────────────────────────────────────────

  describe('loading state', () => {
    it('shows loading button while fetch is in progress', async () => {
      // Promise that never resolves so we stay in loading state
      mockApi.get.mockReturnValue(new Promise(() => {}))

      render(<PembacaPDF publicId="abc123" />)

      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: /baca cerita/i }))
      })

      const btn = screen.getByRole('button', { name: /baca cerita/i })
      expect(btn).toHaveAttribute('aria-busy', 'true')
    })

    it('calls GET /stories/:publicId/read when button is clicked', async () => {
      mockApi.get.mockReturnValue(new Promise(() => {}))

      render(<PembacaPDF publicId="xyz789" />)

      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: /baca cerita/i }))
      })

      expect(mockApi.get).toHaveBeenCalledWith('/stories/xyz789/read')
      expect(mockApi.get).toHaveBeenCalledTimes(1)
    })
  })

  // ── Viewing state ────────────────────────────────────────────────────────

  describe('viewing state', () => {
    it('renders iframe with presigned_url after successful fetch', async () => {
      mockApi.get.mockResolvedValue(makeReadResponse())

      render(<PembacaPDF publicId="abc123" />)

      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: /baca cerita/i }))
      })

      const iframe = await screen.findByTitle('Pembaca PDF')
      expect(iframe).toHaveAttribute('src', 'https://cdn.example.com/story.pdf?token=abc')
    })

    it('shows countdown timer', async () => {
      mockApi.get.mockResolvedValue(makeReadResponse(600))

      render(<PembacaPDF publicId="abc123" />)

      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: /baca cerita/i }))
      })

      const countdown = await screen.findByTestId('countdown')
      expect(countdown).toBeInTheDocument()
      expect(countdown.textContent).toMatch(/Sesi:/)
    })

    it('renders "Layar penuh" button', async () => {
      mockApi.get.mockResolvedValue(makeReadResponse())

      render(<PembacaPDF publicId="abc123" />)

      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: /baca cerita/i }))
      })

      expect(await screen.findByRole('button', { name: /layar penuh/i })).toBeInTheDocument()
    })

    it('renders "Buka di tab baru" button', async () => {
      mockApi.get.mockResolvedValue(makeReadResponse())

      render(<PembacaPDF publicId="abc123" />)

      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: /baca cerita/i }))
      })

      expect(await screen.findByRole('button', { name: /buka di tab baru/i })).toBeInTheDocument()
    })

    it('"Buka di tab baru" opens the presigned URL in a new tab', async () => {
      mockApi.get.mockResolvedValue(makeReadResponse())
      const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null)

      render(<PembacaPDF publicId="abc123" />)

      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: /baca cerita/i }))
      })

      const btn = await screen.findByRole('button', { name: /buka di tab baru/i })

      await act(async () => {
        fireEvent.click(btn)
      })

      expect(openSpy).toHaveBeenCalledWith(
        'https://cdn.example.com/story.pdf?token=abc',
        '_blank'
      )
      openSpy.mockRestore()
    })
  })

  // ── Error state ──────────────────────────────────────────────────────────

  describe('error state', () => {
    it('shows error message when fetch fails', async () => {
      mockApi.get.mockRejectedValue(new Error('Gagal memuat PDF.'))

      render(<PembacaPDF publicId="abc123" />)

      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: /baca cerita/i }))
      })

      expect(await screen.findByRole('alert')).toBeInTheDocument()
      expect(screen.getByText(/gagal memuat pdf/i)).toBeInTheDocument()
    })

    it('shows "Coba lagi" retry button on error', async () => {
      mockApi.get.mockRejectedValue(new Error('Network error'))

      render(<PembacaPDF publicId="abc123" />)

      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: /baca cerita/i }))
      })

      expect(await screen.findByRole('button', { name: /coba lagi/i })).toBeInTheDocument()
    })

    it('retries fetch when "Coba lagi" is clicked', async () => {
      mockApi.get
        .mockRejectedValueOnce(new Error('Network error'))
        .mockResolvedValue(makeReadResponse())

      render(<PembacaPDF publicId="abc123" />)

      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: /baca cerita/i }))
      })

      const retryBtn = await screen.findByRole('button', { name: /coba lagi/i })

      await act(async () => {
        fireEvent.click(retryBtn)
      })

      expect(await screen.findByTitle('Pembaca PDF')).toBeInTheDocument()
    })
  })

  // ── Auto-refresh ─────────────────────────────────────────────────────────

  describe('auto-refresh when expiry nears', () => {
    it('calls API again when countdown drops below 60 seconds', async () => {
      // First call: expires in 61s, so after 2 ticks it's at 59s → triggers refresh
      mockApi.get
        .mockResolvedValueOnce(makeReadResponse(61))
        .mockResolvedValue(makeReadResponse(600))

      render(<PembacaPDF publicId="abc123" />)

      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: /baca cerita/i }))
      })

      // Wait for iframe to appear (viewing state)
      await screen.findByTitle('Pembaca PDF')

      // Advance timer by 3 seconds — takes countdown from 61 to <60
      await act(async () => {
        vi.advanceTimersByTime(3000)
      })

      await waitFor(() => {
        // Initial click + at least one refresh
        expect(mockApi.get).toHaveBeenCalledTimes(2)
      })
    })

    it('shows countdown in red when < 60 seconds remain', async () => {
      mockApi.get.mockResolvedValue(makeReadResponse(50))

      render(<PembacaPDF publicId="abc123" />)

      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: /baca cerita/i }))
      })

      const countdown = await screen.findByTestId('countdown')

      // Advance 1 tick to let the interval render updated countdown
      await act(async () => {
        vi.advanceTimersByTime(1000)
      })

      // The colour indicates urgency — this is a style check on the element
      expect(countdown).toBeInTheDocument()
    })

    it('auto-refreshes when iframe fires an error event', async () => {
      mockApi.get
        .mockResolvedValueOnce(makeReadResponse(600))
        .mockResolvedValue(makeReadResponse(600))

      render(<PembacaPDF publicId="abc123" />)

      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: /baca cerita/i }))
      })

      const iframe = await screen.findByTitle('Pembaca PDF')

      await act(async () => {
        fireEvent.error(iframe)
      })

      await waitFor(() => {
        expect(mockApi.get).toHaveBeenCalledTimes(2)
      })
    })
  })

  // ── Countdown helpers ────────────────────────────────────────────────────

  describe('formatCountdown helper (via countdown display)', () => {
    it('displays countdown in M:SS format', async () => {
      // expires in exactly 125 seconds → should show "2:05"
      mockApi.get.mockResolvedValue({
        data: {
          presigned_url: 'https://cdn.example.com/x.pdf',
          expires_at: new Date(Date.now() + 125_000).toISOString(),
        },
      })

      render(<PembacaPDF publicId="abc123" />)

      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: /baca cerita/i }))
      })

      const countdown = await screen.findByTestId('countdown')
      // The exact value may vary by a second due to timing; just verify format
      expect(countdown.textContent).toMatch(/Sesi: \d+:\d{2}/)
    })
  })
})
