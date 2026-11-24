/**
 * Tests for ItemNotifikasi
 * Requirements: 15.5–15.6
 *
 * Covers:
 * - Each of the 7 sentence templates renders correctly
 * - Unread vs read visual state (class/style difference)
 * - Click triggers PATCH /notifications/:id/read and navigates
 * - Correct navigation destinations per notification type
 * - Lucide icon rendered (aria-hidden)
 * - Relative time is shown
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import React from 'react'

// ─── Mocks ───────────────────────────────────────────────────────────────────

const mockPush = vi.fn()

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}))

vi.mock('@/lib/api', () => ({
  api: { patch: vi.fn() },
}))

// Mock lucide-react icons so JSDOM can render them without SVG errors
vi.mock('lucide-react', () => {
  const icon = ({ 'aria-hidden': ariaHidden, ...props }: Record<string, unknown>) => (
    <svg data-testid="lucide-icon" aria-hidden={ariaHidden as boolean | undefined} {...props} />
  )
  return {
    Star: icon,
    MessageCircle: icon,
    MessageSquare: icon,
    AlertCircle: icon,
    ShieldAlert: icon,
    ShieldCheck: icon,
    Flag: icon,
  }
})

import { api } from '@/lib/api'
import ItemNotifikasi from '@/components/notifikasi/ItemNotifikasi'
import type { Notification } from '@/types/api'

const mockPatch = vi.mocked(api.patch)

// ─── Helpers ─────────────────────────────────────────────────────────────────

function makeNotif(overrides: Partial<Notification>): Notification {
  return {
    id: 'notif-1',
    user_id: 'user-1',
    type: 'story_rated',
    payload: {},
    read_at: null,
    created_at: new Date(Date.now() - 5 * 60 * 1000).toISOString(), // 5 min ago
    ...overrides,
  }
}

// ─── Sentence template tests ──────────────────────────────────────────────────

describe('ItemNotifikasi — sentence templates', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockPatch.mockResolvedValue({ data: {} })
  })

  it('renders story_rated template correctly', () => {
    const notif = makeNotif({
      type: 'story_rated',
      payload: { label: 'Anonim #3', n: 4, title: 'Kisah Sang Pahlawan' },
    })
    render(<ItemNotifikasi notification={notif} />)
    expect(
      screen.getByText(/Anonim #3 memberi 4 bintang di "Kisah Sang Pahlawan"\./)
    ).toBeInTheDocument()
  })

  it('renders message_received template correctly', () => {
    const notif = makeNotif({
      type: 'message_received',
      payload: { label: 'Budi', title: 'Petualangan Malam' },
    })
    render(<ItemNotifikasi notification={notif} />)
    expect(
      screen.getByText(/Budi mengirim pesan di "Petualangan Malam"\./)
    ).toBeInTheDocument()
  })

  it('renders message_reply template correctly', () => {
    const notif = makeNotif({
      type: 'message_reply',
      payload: { label: 'Anonim #7', title: 'Mimpi Sang Ratu' },
    })
    render(<ItemNotifikasi notification={notif} />)
    expect(
      screen.getByText(/Anonim #7 membalas pesanmu di "Mimpi Sang Ratu"\./)
    ).toBeInTheDocument()
  })

  it('renders report_status_changed template correctly', () => {
    const notif = makeNotif({
      type: 'report_status_changed',
      payload: { status: 'Diproses' },
    })
    render(<ItemNotifikasi notification={notif} />)
    expect(
      screen.getByText(/Laporanmu sekarang berstatus Diproses\./)
    ).toBeInTheDocument()
  })

  it('renders sanction_warning template correctly', () => {
    const notif = makeNotif({
      type: 'sanction_warning',
      payload: { time: 'besok pukul 10.00', reason: 'Spam berulang' },
    })
    render(<ItemNotifikasi notification={notif} />)
    expect(
      screen.getByText(/Akunmu akan diblokir besok pukul 10\.00\. Alasan: Spam berulang\./)
    ).toBeInTheDocument()
  })

  it('renders sanction_revoked template correctly', () => {
    const notif = makeNotif({
      type: 'sanction_revoked',
      payload: {},
    })
    render(<ItemNotifikasi notification={notif} />)
    expect(screen.getByText('Blokir akunmu dibatalkan.')).toBeInTheDocument()
  })

  it('renders report_received template correctly', () => {
    const notif = makeNotif({
      type: 'report_received',
      payload: { reason: 'spam', report_id: 'rep-123' },
    })
    render(<ItemNotifikasi notification={notif} />)
    expect(screen.getByText(/Ada laporan baru \(spam\)\./)).toBeInTheDocument()
  })
})

// ─── Unread vs read state ─────────────────────────────────────────────────────

describe('ItemNotifikasi — unread/read visual state', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockPatch.mockResolvedValue({ data: {} })
  })

  it('shows blue dot for unread notification', () => {
    const notif = makeNotif({ read_at: null })
    render(<ItemNotifikasi notification={notif} />)
    const dot = screen.getByTestId('unread-dot')
    expect(dot).toBeInTheDocument()
    expect(dot).toHaveStyle({ backgroundColor: 'var(--link)' })
  })

  it('does not show blue dot for read notification', () => {
    const notif = makeNotif({ read_at: new Date().toISOString() })
    render(<ItemNotifikasi notification={notif} />)
    expect(screen.queryByTestId('unread-dot')).not.toBeInTheDocument()
  })

  it('applies link-tint background for unread notification', () => {
    const notif = makeNotif({ read_at: null })
    const { container } = render(<ItemNotifikasi notification={notif} />)
    const wrapper = container.firstChild as HTMLElement
    // The root button/element should have the unread background
    expect(wrapper).toHaveStyle({ background: 'var(--link-tint)' })
  })

  it('does not apply link-tint background for read notification', () => {
    const notif = makeNotif({ read_at: new Date().toISOString() })
    const { container } = render(<ItemNotifikasi notification={notif} />)
    const wrapper = container.firstChild as HTMLElement
    expect(wrapper).not.toHaveStyle({ background: 'var(--link-tint)' })
  })
})

// ─── Click behaviour ──────────────────────────────────────────────────────────

describe('ItemNotifikasi — click behaviour', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockPush.mockReset()
    mockPatch.mockResolvedValue({ data: {} })
  })

  it('calls PATCH /notifications/:id/read on click', async () => {
    const notif = makeNotif({
      id: 'notif-42',
      type: 'story_rated',
      payload: { label: 'Ali', n: 5, title: 'Cerita' },
    })
    render(<ItemNotifikasi notification={notif} />)
    fireEvent.click(screen.getByRole('button'))
    await waitFor(() => {
      expect(mockPatch).toHaveBeenCalledWith('/notifications/notif-42/read')
    })
  })

  it('navigates to /cerita/:story_id for story_rated', async () => {
    const notif = makeNotif({
      type: 'story_rated',
      payload: { label: 'Ali', n: 5, title: 'Cerita', story_id: 'abc123' },
    })
    render(<ItemNotifikasi notification={notif} />)
    fireEvent.click(screen.getByRole('button'))
    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/cerita/abc123')
    })
  })

  it('navigates to /cerita/:story_id for message_received', async () => {
    const notif = makeNotif({
      type: 'message_received',
      payload: { label: 'Ali', title: 'Cerita', story_id: 'xyz789' },
    })
    render(<ItemNotifikasi notification={notif} />)
    fireEvent.click(screen.getByRole('button'))
    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/cerita/xyz789')
    })
  })

  it('navigates to /cerita/:story_id for message_reply', async () => {
    const notif = makeNotif({
      type: 'message_reply',
      payload: { label: 'Ali', title: 'Cerita', story_id: 'sto-1' },
    })
    render(<ItemNotifikasi notification={notif} />)
    fireEvent.click(screen.getByRole('button'))
    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/cerita/sto-1')
    })
  })

  it('navigates to /dashboard for report_status_changed', async () => {
    const notif = makeNotif({
      type: 'report_status_changed',
      payload: { status: 'Selesai', report_id: 'rep-1' },
    })
    render(<ItemNotifikasi notification={notif} />)
    fireEvent.click(screen.getByRole('button'))
    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/dashboard')
    })
  })

  it('navigates to /dashboard for sanction_warning', async () => {
    const notif = makeNotif({
      type: 'sanction_warning',
      payload: { time: 'besok', reason: 'Spam' },
    })
    render(<ItemNotifikasi notification={notif} />)
    fireEvent.click(screen.getByRole('button'))
    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/dashboard')
    })
  })

  it('navigates to /dashboard for sanction_revoked', async () => {
    const notif = makeNotif({
      type: 'sanction_revoked',
      payload: {},
    })
    render(<ItemNotifikasi notification={notif} />)
    fireEvent.click(screen.getByRole('button'))
    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/dashboard')
    })
  })

  it('navigates to /admin/laporan/:report_id for report_received', async () => {
    const notif = makeNotif({
      type: 'report_received',
      payload: { reason: 'spam', report_id: 'rep-99' },
    })
    render(<ItemNotifikasi notification={notif} />)
    fireEvent.click(screen.getByRole('button'))
    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/admin/laporan/rep-99')
    })
  })

  it('still navigates even if PATCH fails', async () => {
    mockPatch.mockRejectedValue(new Error('Network error'))
    const notif = makeNotif({
      type: 'story_rated',
      payload: { label: 'Ali', n: 5, title: 'Cerita', story_id: 'abc' },
    })
    render(<ItemNotifikasi notification={notif} />)
    fireEvent.click(screen.getByRole('button'))
    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/cerita/abc')
    })
  })
})

// ─── Icon rendering ───────────────────────────────────────────────────────────

describe('ItemNotifikasi — icon', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockPatch.mockResolvedValue({ data: {} })
  })

  it('renders a Lucide icon with aria-hidden', () => {
    const notif = makeNotif({
      type: 'story_rated',
      payload: { label: 'Ali', n: 5, title: 'Cerita' },
    })
    render(<ItemNotifikasi notification={notif} />)
    const icon = screen.getByTestId('lucide-icon')
    expect(icon).toBeInTheDocument()
    expect(icon).toHaveAttribute('aria-hidden', 'true')
  })
})

// ─── Relative time ────────────────────────────────────────────────────────────

describe('ItemNotifikasi — relative time', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockPatch.mockResolvedValue({ data: {} })
  })

  it('shows relative time text for a notification', () => {
    const notif = makeNotif({
      type: 'sanction_revoked',
      payload: {},
      created_at: new Date(Date.now() - 2 * 60 * 1000).toISOString(), // 2 min ago
    })
    render(<ItemNotifikasi notification={notif} />)
    // Should show something with "mnt" or "menit" or "baru saja"
    const timeEl = screen.getByTestId('relative-time')
    expect(timeEl).toBeInTheDocument()
    expect(timeEl.textContent).toMatch(/mnt|jam|hari|baru saja/i)
  })
})
