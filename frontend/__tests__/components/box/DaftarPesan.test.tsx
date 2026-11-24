/**
 * Tests for DaftarPesan component
 *
 * Requirements: 11.1–11.7, 17.3
 * - Skeleton loading state
 * - Error banner + "Coba lagi" retry button
 * - Empty state
 * - Renders messages list
 * - Calls retry() when "Coba lagi" is clicked
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import type { Message } from '@/types/api'

// ─── Mocks ───────────────────────────────────────────────────────────────────

vi.mock('@/hooks/useMessages', () => ({
  useMessages: vi.fn(),
}))

vi.mock('@/components/ui/ToastProvider', () => ({
  useToast: vi.fn(() => ({ toast: vi.fn() })),
}))

vi.mock('@/components/box/KartuPesan', () => ({
  default: ({ message }: { message: Message }) => (
    <div data-testid="kartu-pesan">{message.id}</div>
  ),
}))

// ─── Imports after mocks ──────────────────────────────────────────────────────

import { useMessages } from '@/hooks/useMessages'
import DaftarPesan from '@/components/box/DaftarPesan'

const mockUseMessages = vi.mocked(useMessages)

// ─── Test data ────────────────────────────────────────────────────────────────

function makeMessage(id: string, overrides?: Partial<Message>): Message {
  return {
    id,
    story_id: 'story-1',
    user_id: 'user-1',
    is_anonymous: false,
    anon_number: null,
    display_name: 'Pembaca',
    avatar_url: null,
    body: `Isi pesan ${id}`,
    parent_id: null,
    status: 'active',
    is_author_reply: false,
    created_at: '2024-01-01T00:00:00Z',
    replies: [],
    ...overrides,
  }
}

type HookOverrides = {
  messages?: Message[]
  isLoading?: boolean
  isLoadingMore?: boolean
  error?: unknown
  hasMore?: boolean
  loadMore?: () => void
  retry?: () => void
  markRead?: () => Promise<void>
}

function setupHook(overrides: HookOverrides = {}) {
  mockUseMessages.mockReturnValue({
    messages: [],
    nextCursor: null,
    isLoading: false,
    isLoadingMore: false,
    error: null,
    hasMore: false,
    loadMore: vi.fn(),
    markRead: vi.fn().mockResolvedValue(undefined),
    retry: vi.fn(),
    ...overrides,
  })
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('DaftarPesan', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // ── Loading state (Req 11, 17.3) ─────────────────────────────────────────

  it('shows 3 skeleton placeholders while loading', () => {
    setupHook({ isLoading: true })
    render(<DaftarPesan publicId="pub-1" />)
    // Skeleton blocks render with aria-hidden="true"
    const skeletons = document.querySelectorAll('.skeleton')
    // 3 MessageSkeleton cards × (circle + text lines each)
    expect(skeletons.length).toBeGreaterThanOrEqual(3)
  })

  it('renders section with aria-label "Daftar pesan" while loading', () => {
    setupHook({ isLoading: true })
    render(<DaftarPesan publicId="pub-1" />)
    expect(screen.getByRole('region', { name: 'Daftar pesan' })).toBeInTheDocument()
  })

  // ── Error state (Req 17.3) ───────────────────────────────────────────────

  it('shows error banner when fetch fails', () => {
    setupHook({ error: new Error('Network error'), messages: [] })
    render(<DaftarPesan publicId="pub-1" />)
    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(screen.getByText(/Gagal memuat pesan/i)).toBeInTheDocument()
  })

  it('shows "Coba lagi" button in error state', () => {
    setupHook({ error: new Error('Network error'), messages: [] })
    render(<DaftarPesan publicId="pub-1" />)
    expect(screen.getByRole('button', { name: /Coba lagi/i })).toBeInTheDocument()
  })

  it('calls retry() when "Coba lagi" is clicked', () => {
    const retry = vi.fn()
    setupHook({ error: new Error('Network error'), messages: [], retry })
    render(<DaftarPesan publicId="pub-1" />)
    fireEvent.click(screen.getByRole('button', { name: /Coba lagi/i }))
    expect(retry).toHaveBeenCalledOnce()
  })

  // ── Empty state ──────────────────────────────────────────────────────────

  it('shows "Belum ada pesan." when messages list is empty', () => {
    setupHook({ messages: [] })
    render(<DaftarPesan publicId="pub-1" />)
    expect(screen.getByText('Belum ada pesan.')).toBeInTheDocument()
  })

  // ── Loaded state ─────────────────────────────────────────────────────────

  it('renders a KartuPesan for each root message', () => {
    const messages = [makeMessage('msg-1'), makeMessage('msg-2')]
    setupHook({ messages })
    render(<DaftarPesan publicId="pub-1" />)
    const cards = screen.getAllByTestId('kartu-pesan')
    expect(cards).toHaveLength(2)
  })

  it('shows "Muat lebih banyak" button when hasMore is true', () => {
    setupHook({ messages: [makeMessage('msg-1')], hasMore: true })
    render(<DaftarPesan publicId="pub-1" />)
    expect(screen.getByRole('button', { name: /Muat lebih banyak/i })).toBeInTheDocument()
  })

  it('calls loadMore() when "Muat lebih banyak" is clicked', () => {
    const loadMore = vi.fn()
    setupHook({ messages: [makeMessage('msg-1')], hasMore: true, loadMore })
    render(<DaftarPesan publicId="pub-1" />)
    fireEvent.click(screen.getByRole('button', { name: /Muat lebih banyak/i }))
    expect(loadMore).toHaveBeenCalledOnce()
  })

  it('does not show "Muat lebih banyak" when hasMore is false', () => {
    setupHook({ messages: [makeMessage('msg-1')], hasMore: false })
    render(<DaftarPesan publicId="pub-1" />)
    expect(screen.queryByRole('button', { name: /Muat lebih banyak/i })).not.toBeInTheDocument()
  })
})
