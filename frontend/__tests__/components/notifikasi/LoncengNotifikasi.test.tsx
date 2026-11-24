/**
 * Tests for LoncengNotifikasi + DropdownNotifikasi
 * Requirements: 15.3–15.4
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'

// ─── Mocks ───────────────────────────────────────────────────────────────────

const mockPush = vi.fn()

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}))

vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string
    children: React.ReactNode
    [key: string]: unknown
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}))

vi.mock('@/hooks/useNotifications', () => ({
  useNotifications: vi.fn(),
  useNotificationList: vi.fn(),
}))

vi.mock('@/lib/api', () => ({
  api: { patch: vi.fn() },
}))

import { useNotifications, useNotificationList } from '@/hooks/useNotifications'
import LoncengNotifikasi from '@/components/notifikasi/LoncengNotifikasi'
import type { Notification } from '@/types/api'

const mockUseNotifications = vi.mocked(useNotifications)
const mockUseNotificationList = vi.mocked(useNotificationList)

function makeNotif(overrides?: Partial<Notification>): Notification {
  return {
    id: 'n1',
    user_id: 'u1',
    type: 'story_rated',
    payload: { label: 'Anonim #1', n: 5, title: 'Cerita Keren' },
    read_at: null,
    created_at: new Date(Date.now() - 60_000).toISOString(),
    ...overrides,
  }
}

function setupHooks(unreadCount = 0, notifications: Notification[] = []) {
  mockUseNotifications.mockReturnValue({
    unreadCount,
    isLoading: false,
    error: null,
    mutate: vi.fn(),
  })
  mockUseNotificationList.mockReturnValue({
    notifications,
    isLoading: false,
    error: null,
    mutate: vi.fn(),
  })
}

describe('LoncengNotifikasi', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockPush.mockReset()
    // Default: desktop width
    Object.defineProperty(window, 'innerWidth', { value: 1024, writable: true })
  })

  it('renders bell button with aria-label "Notifikasi" (Req 15.3)', () => {
    setupHooks(0)
    render(<LoncengNotifikasi />)
    expect(screen.getByRole('button', { name: /Notifikasi/i })).toBeInTheDocument()
  })

  it('shows no badge when unreadCount is 0 (Req 15.3)', () => {
    setupHooks(0)
    render(<LoncengNotifikasi />)
    // Badge span should not be rendered
    expect(screen.queryByText(/\d/)).not.toBeInTheDocument()
  })

  it('shows badge "5" for unreadCount=5 (Req 15.3)', () => {
    setupHooks(5)
    render(<LoncengNotifikasi />)
    expect(screen.getByText('5')).toBeInTheDocument()
  })

  it('shows badge "99+" for unreadCount=100 (Req 15.3)', () => {
    setupHooks(100)
    render(<LoncengNotifikasi />)
    expect(screen.getByText('99+')).toBeInTheDocument()
  })

  it('shows badge "99+" for unreadCount=99+1 (boundary)', () => {
    setupHooks(200)
    render(<LoncengNotifikasi />)
    expect(screen.getByText('99+')).toBeInTheDocument()
  })

  it('shows badge "99" for unreadCount=99 (boundary — not capped)', () => {
    setupHooks(99)
    render(<LoncengNotifikasi />)
    expect(screen.getByText('99')).toBeInTheDocument()
  })

  it('aria-label mentions unread count when > 0 (Req 15.2)', () => {
    setupHooks(3)
    render(<LoncengNotifikasi />)
    expect(screen.getByRole('button', { name: /3 belum dibaca/i })).toBeInTheDocument()
  })

  it('opens dropdown on click (desktop) (Req 15.3)', () => {
    setupHooks(0)
    render(<LoncengNotifikasi />)
    fireEvent.click(screen.getByRole('button', { name: /Notifikasi/i }))
    expect(screen.getByRole('region', { name: /Notifikasi terbaru/i })).toBeInTheDocument()
  })

  it('closes dropdown on Escape (Req 15.3)', () => {
    setupHooks(0)
    render(<LoncengNotifikasi />)
    fireEvent.click(screen.getByRole('button', { name: /Notifikasi/i }))
    expect(screen.getByRole('region', { name: /Notifikasi terbaru/i })).toBeInTheDocument()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('region', { name: /Notifikasi terbaru/i })).not.toBeInTheDocument()
  })

  it('closes dropdown on outside click', () => {
    setupHooks(0)
    const { container } = render(
      <div>
        <LoncengNotifikasi />
        <button data-testid="outside">outside</button>
      </div>
    )
    fireEvent.click(screen.getByRole('button', { name: /Notifikasi/i }))
    expect(screen.getByRole('region', { name: /Notifikasi terbaru/i })).toBeInTheDocument()
    fireEvent.mouseDown(container.querySelector('[data-testid="outside"]')!)
    expect(screen.queryByRole('region', { name: /Notifikasi terbaru/i })).not.toBeInTheDocument()
  })

  it('navigates to /notifikasi on mobile click (Req 15.3)', () => {
    Object.defineProperty(window, 'innerWidth', { value: 375, writable: true })
    setupHooks(0)
    render(<LoncengNotifikasi />)
    fireEvent.click(screen.getByRole('button', { name: /Notifikasi/i }))
    expect(mockPush).toHaveBeenCalledWith('/notifikasi')
    // Dropdown should not appear
    expect(screen.queryByRole('region', { name: /Notifikasi terbaru/i })).not.toBeInTheDocument()
  })
})

describe('DropdownNotifikasi', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    Object.defineProperty(window, 'innerWidth', { value: 1024, writable: true })
  })

  it('shows "Belum ada notifikasi" when list is empty (Req 15.3)', () => {
    setupHooks(0, [])
    render(<LoncengNotifikasi />)
    fireEvent.click(screen.getByRole('button', { name: /Notifikasi/i }))
    expect(screen.getByText('Belum ada notifikasi.')).toBeInTheDocument()
  })

  it('shows "Lihat semua" link to /notifikasi (Req 15.4)', () => {
    setupHooks(0, [])
    render(<LoncengNotifikasi />)
    fireEvent.click(screen.getByRole('button', { name: /Notifikasi/i }))
    const link = screen.getByRole('link', { name: /Lihat semua/i })
    expect(link).toBeInTheDocument()
    expect(link).toHaveAttribute('href', '/notifikasi')
  })

  it('renders up to 5 notification rows (Req 15.3)', () => {
    const notifs = Array.from({ length: 5 }, (_, i) =>
      makeNotif({ id: `n${i}`, payload: { label: `User${i}`, n: i + 1, title: `Story${i}` } })
    )
    setupHooks(5, notifs)
    render(<LoncengNotifikasi />)
    fireEvent.click(screen.getByRole('button', { name: /Notifikasi/i }))
    // 5 list items should be present
    const items = screen.getAllByRole('listitem')
    expect(items.length).toBe(5)
  })

  it('renders unread notification with correct text (story_rated)', () => {
    const notif = makeNotif({
      type: 'story_rated',
      payload: { label: 'Anonim #1', n: 4, title: 'Cerita Keren' },
      read_at: null,
    })
    setupHooks(1, [notif])
    render(<LoncengNotifikasi />)
    fireEvent.click(screen.getByRole('button', { name: /Notifikasi/i }))
    expect(screen.getByText(/Anonim #1 memberi 4 bintang di "Cerita Keren"/)).toBeInTheDocument()
  })

  it('renders read notification (read_at set)', () => {
    const notif = makeNotif({ read_at: new Date().toISOString() })
    setupHooks(0, [notif])
    render(<LoncengNotifikasi />)
    fireEvent.click(screen.getByRole('button', { name: /Notifikasi/i }))
    expect(screen.getByRole('listitem')).toBeInTheDocument()
  })

  it('closes dropdown when "Lihat semua" is clicked (Req 15.4)', () => {
    setupHooks(0, [])
    render(<LoncengNotifikasi />)
    fireEvent.click(screen.getByRole('button', { name: /Notifikasi/i }))
    fireEvent.click(screen.getByRole('link', { name: /Lihat semua/i }))
    expect(screen.queryByRole('region', { name: /Notifikasi terbaru/i })).not.toBeInTheDocument()
  })

  it('calls PATCH /notifications/:id/read when row clicked', async () => {
    const { api } = await import('@/lib/api')
    vi.mocked(api.patch).mockResolvedValue({ data: {} })

    const notif = makeNotif()
    setupHooks(1, [notif])
    render(<LoncengNotifikasi />)
    fireEvent.click(screen.getByRole('button', { name: /Notifikasi/i }))

    const row = screen.getByRole('button', { name: /Anonim #1 memberi 5 bintang/i })
    fireEvent.click(row)

    await waitFor(() => {
      expect(vi.mocked(api.patch)).toHaveBeenCalledWith('/notifications/n1/read')
    })
  })
})
