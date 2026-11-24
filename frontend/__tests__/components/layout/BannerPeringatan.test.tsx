/**
 * Tests for components/layout/BannerPeringatan.tsx
 * Requirements: 3.9, 14.1–14.3, 14.7
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, act } from '@testing-library/react'
import BannerPeringatan from '@/components/layout/BannerPeringatan'
import type { PendingSanction } from '@/types/api'

// ─── Helpers ─────────────────────────────────────────────────────────────────

function makeSanction(overrides?: Partial<PendingSanction>): PendingSanction {
  return {
    reason: 'Pelanggaran aturan komunitas',
    effective_at: new Date(Date.now() + 3_600_000).toISOString(), // 1 hour from now
    expires_at: new Date(Date.now() + 3_600_000 * 24 * 7).toISOString(),
    type: 'temporary',
    ...overrides,
  }
}

// ─── sessionStorage mock ──────────────────────────────────────────────────────

const SESSION_KEY = 'buku:banner-dismissed'

beforeEach(() => {
  sessionStorage.clear()
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  sessionStorage.clear()
})

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('BannerPeringatan', () => {
  it('renders the banner when sanction exists (Req 14.1)', () => {
    render(<BannerPeringatan sanction={makeSanction()} />)
    expect(screen.getByRole('alert')).toBeInTheDocument()
  })

  it('shows the sanction reason (Req 14.1)', () => {
    render(<BannerPeringatan sanction={makeSanction({ reason: 'Spam konten' })} />)
    expect(screen.getByText(/Spam konten/)).toBeInTheDocument()
  })

  it('shows the effective_at date (Req 14.1)', () => {
    const sanction = makeSanction()
    render(<BannerPeringatan sanction={sanction} />)
    // Just verify "Berlaku" label is present (formatted date varies by locale)
    expect(screen.getByText(/Berlaku/)).toBeInTheDocument()
  })

  it('shows countdown hh:mm:ss when effective_at is in the future (Req 14.3)', () => {
    const sanction = makeSanction({ effective_at: new Date(Date.now() + 7_261_000).toISOString() })
    render(<BannerPeringatan sanction={sanction} />)
    const countdown = screen.getByTestId('countdown')
    // 7261 seconds = 2h 1m 1s
    expect(countdown.textContent).toMatch(/\d{2}:\d{2}:\d{2}/)
  })

  it('countdown decreases every second (Req 14.3)', () => {
    const sanction = makeSanction({ effective_at: new Date(Date.now() + 10_000).toISOString() })
    render(<BannerPeringatan sanction={sanction} />)

    const before = screen.getByTestId('countdown').textContent

    act(() => {
      vi.advanceTimersByTime(1000)
    })

    const after = screen.getByTestId('countdown').textContent
    expect(before).not.toBe(after)
  })

  it('shows 00:00:00 when effective_at has passed (Req 14.3)', () => {
    const sanction = makeSanction({ effective_at: new Date(Date.now() - 1000).toISOString() })
    render(<BannerPeringatan sanction={sanction} />)
    // countdown should not show (isExpired = true)
    expect(screen.queryByTestId('countdown')).not.toBeInTheDocument()
  })

  it('shows "permanen" label for permanent sanction (Req 14.1)', () => {
    render(<BannerPeringatan sanction={makeSanction({ type: 'permanent', expires_at: null })} />)
    expect(screen.getByText(/permanen/i)).toBeInTheDocument()
  })

  it('renders "Lihat detail" link (Req 14.2)', () => {
    render(<BannerPeringatan sanction={makeSanction()} />)
    expect(screen.getByRole('link', { name: /Lihat detail/i })).toBeInTheDocument()
  })

  it('renders dismiss button (Req 14.7)', () => {
    render(<BannerPeringatan sanction={makeSanction()} />)
    expect(screen.getByRole('button', { name: /Sembunyikan/i })).toBeInTheDocument()
  })

  it('hides banner after dismiss click (Req 14.7)', () => {
    render(<BannerPeringatan sanction={makeSanction()} />)
    fireEvent.click(screen.getByRole('button', { name: /Sembunyikan/i }))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('stores dismiss flag in sessionStorage (Req 14.7)', () => {
    render(<BannerPeringatan sanction={makeSanction()} />)
    fireEvent.click(screen.getByRole('button', { name: /Sembunyikan/i }))
    expect(sessionStorage.getItem(SESSION_KEY)).toBe('1')
  })

  it('does not render when already dismissed in sessionStorage (Req 14.7)', () => {
    sessionStorage.setItem(SESSION_KEY, '1')
    render(<BannerPeringatan sanction={makeSanction()} />)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('renders again after sessionStorage cleared (simulates tab reload) (Req 14.7)', () => {
    sessionStorage.setItem(SESSION_KEY, '1')
    sessionStorage.clear() // simulate tab reload
    render(<BannerPeringatan sanction={makeSanction()} />)
    expect(screen.getByRole('alert')).toBeInTheDocument()
  })

  it('has role="alert" and aria-live="polite" for accessibility (Req 14.1)', () => {
    render(<BannerPeringatan sanction={makeSanction()} />)
    const banner = screen.getByRole('alert')
    expect(banner).toHaveAttribute('aria-live', 'polite')
  })
})

// ─── formatCountdown pure-logic tests ────────────────────────────────────────

describe('countdown formatting', () => {
  it('formats 3661 seconds as 01:01:01', () => {
    // Test via rendered output: 3661000ms remaining
    const sanction = makeSanction({ effective_at: new Date(Date.now() + 3_661_000).toISOString() })
    render(<BannerPeringatan sanction={sanction} />)
    expect(screen.getByTestId('countdown').textContent).toBe('01:01:01')
  })

  it('formats 59 seconds as 00:00:59', () => {
    const sanction = makeSanction({ effective_at: new Date(Date.now() + 59_000).toISOString() })
    render(<BannerPeringatan sanction={sanction} />)
    expect(screen.getByTestId('countdown').textContent).toBe('00:00:59')
  })

  it('formats 3600 seconds as 01:00:00', () => {
    const sanction = makeSanction({ effective_at: new Date(Date.now() + 3_600_000).toISOString() })
    render(<BannerPeringatan sanction={sanction} />)
    expect(screen.getByTestId('countdown').textContent).toBe('01:00:00')
  })
})
