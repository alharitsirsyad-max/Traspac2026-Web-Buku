/**
 * Tests for Halaman Notifikasi (/notifikasi/page.tsx)
 * Requirements: 15.7–15.8
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import type { Notification } from '@/types/api'

// ─── Mocks ───────────────────────────────────────────────────────────────────

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/notifikasi',
}))

vi.mock('@/hooks/useNotifications', () => ({
  useNotificationPage: vi.fn(),
}))

// Keep ItemNotifikasi simple so tests stay focused on the page
vi.mock('@/components/notifikasi/ItemNotifikasi', () => ({
  default: ({ notification }: { notification: Notification }) => (
    <div data-testid="item-notifikasi">{notification.id}</div>
  ),
}))

// ─── Imports after mocks ──────────────────────────────────────────────────────

import { useNotificationPage } from '@/hooks/useNotifications'
import NotifikasiPage from '@/app/(main)/notifikasi/page'

const mockUseNotificationPage = vi.mocked(useNotificationPage)

// ─── Test data ────────────────────────────────────────────────────────────────

function makeNotification(id: string): Notification {
  return {
    id,
    user_id: 'user-1',
    type: 'story_rated',
    payload: { label: 'Seseorang', n: 5, title: 'Cerita Bagus' },
    read_at: null,
    created_at: '2024-01-01T00:00:00Z',
  }
}

const notification1 = makeNotification('notif-1')
const notification2 = makeNotification('notif-2')

// ─── Default hook setup ───────────────────────────────────────────────────────

type HookOverrides = {
  notifications?: Notification[]
  isLoading?: boolean
  hasMore?: boolean
  loadMore?: () => Promise<void>
  markAllRead?: () => Promise<void>
  mutate?: () => void
}

function setupHook(overrides: HookOverrides = {}) {
  mockUseNotificationPage.mockReturnValue({
    notifications: [],
    isLoading: false,
    hasMore: false,
    loadMore: vi.fn(),
    markAllRead: vi.fn(),
    mutate: vi.fn(),
    ...overrides,
  })
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('Notifikasi Page (/notifikasi)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // 1. renders loading skeletons
  it('renders loading skeletons while loading', () => {
    setupHook({ isLoading: true, notifications: [] })
    render(<NotifikasiPage />)
    // Skeletons render as divs with aria-hidden="true" (from Skeleton component)
    const loadingRegion = screen.getByLabelText('Memuat notifikasi')
    expect(loadingRegion).toBeInTheDocument()
    // Should have 5 skeleton children
    const skeletons = loadingRegion.querySelectorAll('[aria-hidden="true"]')
    expect(skeletons).toHaveLength(5)
  })

  // 2. renders empty state
  it('renders empty state when no notifications', () => {
    setupHook({ notifications: [], isLoading: false })
    render(<NotifikasiPage />)
    expect(screen.getByText('Belum ada notifikasi.')).toBeInTheDocument()
  })

  // 3. renders notification list
  it('renders a list item for each notification', () => {
    setupHook({ notifications: [notification1, notification2], isLoading: false })
    render(<NotifikasiPage />)
    const items = screen.getAllByTestId('item-notifikasi')
    expect(items).toHaveLength(2)
    expect(screen.getByText('notif-1')).toBeInTheDocument()
    expect(screen.getByText('notif-2')).toBeInTheDocument()
  })

  // 4. mark all read button calls markAllRead
  it('calls markAllRead when "Tandai semua dibaca" button is clicked', () => {
    const markAllRead = vi.fn()
    setupHook({ notifications: [notification1], isLoading: false, markAllRead })
    render(<NotifikasiPage />)
    fireEvent.click(screen.getByRole('button', { name: /Tandai semua dibaca/i }))
    expect(markAllRead).toHaveBeenCalledOnce()
  })

  // 5. mark all read button is disabled when list is empty
  it('disables "Tandai semua dibaca" button when notification list is empty', () => {
    setupHook({ notifications: [], isLoading: false })
    render(<NotifikasiPage />)
    const btn = screen.getByRole('button', { name: /Tandai semua dibaca/i })
    expect(btn).toBeDisabled()
  })

  // 6. shows "Muat lebih banyak" button when hasMore is true
  it('shows "Muat lebih banyak" button when hasMore is true', () => {
    setupHook({ notifications: [notification1], isLoading: false, hasMore: true })
    render(<NotifikasiPage />)
    expect(screen.getByRole('button', { name: /Muat lebih banyak/i })).toBeInTheDocument()
  })

  // 7. hides "Muat lebih banyak" button when hasMore is false
  it('does not render "Muat lebih banyak" button when hasMore is false', () => {
    setupHook({ notifications: [notification1], isLoading: false, hasMore: false })
    render(<NotifikasiPage />)
    expect(screen.queryByRole('button', { name: /Muat lebih banyak/i })).not.toBeInTheDocument()
  })
})
