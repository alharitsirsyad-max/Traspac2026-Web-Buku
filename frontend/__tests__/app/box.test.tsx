/**
 * Tests for Halaman Box Cerita (Requirements 9.1–9.8)
 *
 * Tests:
 * - hidden/removed story shows "Cerita ini tidak tersedia."
 * - author banner shows for story owner
 * - action bar renders "Salin link" and "Bagikan" (when Web Share available)
 * - "Laporkan" icon absent when viewing own story
 * - "Laporkan" icon present when viewing another's story
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import type { Story, Me, MyIdentity } from '@/types/api'

// ─── Mocks ───────────────────────────────────────────────────────────────────

vi.mock('next/navigation', () => ({
  useParams: vi.fn(),
}))

vi.mock('@/hooks/useStory', () => ({
  useStory: vi.fn(),
}))

vi.mock('@/hooks/useMe', () => ({
  useMe: vi.fn(),
}))

vi.mock('@/hooks/useMyIdentity', () => ({
  useMyIdentity: vi.fn(),
}))

vi.mock('@/components/ui/ToastProvider', () => ({
  useToast: vi.fn(),
}))

vi.mock('@/components/box/PembacaPDF', () => ({
  default: () => <div data-testid="pembaca-pdf">PembacaPDF</div>,
}))

// ─── Imports after mocks ──────────────────────────────────────────────────────

import { useParams } from 'next/navigation'
import { useStory } from '@/hooks/useStory'
import { useMe } from '@/hooks/useMe'
import { useMyIdentity } from '@/hooks/useMyIdentity'
import { useToast } from '@/components/ui/ToastProvider'
import HalamanBox from '@/app/(main)/cerita/[publicId]/page'

const mockUseParams = vi.mocked(useParams)
const mockUseStory = vi.mocked(useStory)
const mockUseMe = vi.mocked(useMe)
const mockUseMyIdentity = vi.mocked(useMyIdentity)
const mockUseToast = vi.mocked(useToast)

// ─── Test data ────────────────────────────────────────────────────────────────

function makeStory(overrides?: Partial<Story>): Story {
  return {
    id: 'story-abc',
    public_id: 'pub-abc',
    title: 'Judul Cerita Keren',
    is_anonymous: false,
    author_id: 'user-author',
    author: { display_name: 'Penulis Asli', avatar_url: null },
    age_rating: { id: 1, label: 'Semua Umur' },
    genres: [{ id: 1, name: 'Romansa' }],
    stats: { view_count: 100, rating_sum: 40, rating_count: 8, message_count: 5, avg_rating: 5 },
    status: 'active',
    created_at: '2024-06-01T00:00:00Z',
    ...overrides,
  }
}

function makeMe(overrides?: Partial<Me>): Me {
  return {
    id: 'user-viewer',
    email: 'viewer@example.com',
    display_name: 'Pembaca',
    bio: '',
    avatar_url: null,
    role: 'user',
    ...overrides,
  }
}

const defaultIdentity: MyIdentity = {
  has_review: false,
  is_anonymous: null,
  anon_number: null,
}

// ─── Setup helpers ────────────────────────────────────────────────────────────

function setupMocks({
  story = makeStory(),
  me = makeMe(),
  identity = defaultIdentity,
  isLoading = false,
}: {
  story?: Story | null
  me?: Me | null
  identity?: MyIdentity
  isLoading?: boolean
} = {}) {
  mockUseParams.mockReturnValue({ publicId: 'pub-abc' })

  mockUseStory.mockReturnValue({
    story,
    isLoading,
    error: null,
    mutate: vi.fn(),
  })

  mockUseMe.mockReturnValue({
    me,
    isLoading: false,
    error: null,
    mutate: vi.fn(),
    hasPendingSanction: false,
  })

  mockUseMyIdentity.mockReturnValue({
    identity,
    isLoading: false,
    error: null,
    mutate: vi.fn(),
  })

  mockUseToast.mockReturnValue({
    toast: vi.fn(),
  })
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('HalamanBox (/cerita/[publicId])', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  // Req 9.7: hidden/removed story → "Cerita ini tidak tersedia."
  it('shows unavailable page when story status is hidden (non-author)', () => {
    setupMocks({
      story: makeStory({ status: 'hidden' }),
      me: makeMe({ id: 'other-user' }),
    })
    render(<HalamanBox />)
    expect(screen.getByText('Cerita ini tidak tersedia.')).toBeInTheDocument()
  })

  it('shows unavailable page when story status is removed (non-author)', () => {
    setupMocks({
      story: makeStory({ status: 'removed' }),
      me: makeMe({ id: 'other-user' }),
    })
    render(<HalamanBox />)
    expect(screen.getByText('Cerita ini tidak tersedia.')).toBeInTheDocument()
  })

  it('shows story content when status is hidden but viewer is the author', () => {
    setupMocks({
      story: makeStory({ status: 'hidden', author_id: 'user-author' }),
      me: makeMe({ id: 'user-author' }),
    })
    render(<HalamanBox />)
    expect(screen.queryByText('Cerita ini tidak tersedia.')).not.toBeInTheDocument()
    expect(screen.getByText('Judul Cerita Keren')).toBeInTheDocument()
  })

  it('shows unavailable page when story is null (not found)', () => {
    setupMocks({ story: null })
    render(<HalamanBox />)
    expect(screen.getByText('Cerita ini tidak tersedia.')).toBeInTheDocument()
  })

  // Req 9.8: author banner
  it('shows author banner when viewing own story', () => {
    setupMocks({
      story: makeStory({ author_id: 'user-author' }),
      me: makeMe({ id: 'user-author' }),
    })
    render(<HalamanBox />)
    expect(
      screen.getByText(/Ini ceritamu.*kamu tidak bisa memberi bintang/i)
    ).toBeInTheDocument()
  })

  it('does not show author banner when viewing another story', () => {
    setupMocks({
      story: makeStory({ author_id: 'user-author' }),
      me: makeMe({ id: 'different-user' }),
    })
    render(<HalamanBox />)
    expect(screen.queryByText(/Ini ceritamu/i)).not.toBeInTheDocument()
  })

  // Req 9.5/9.6: action bar
  it('renders "Salin link" button in action bar', () => {
    setupMocks()
    render(<HalamanBox />)
    expect(screen.getByRole('button', { name: /Salin link/i })).toBeInTheDocument()
  })

  // Req 9.5: "Laporkan" absent for own story
  it('does not show "Laporkan" button when viewing own story', () => {
    setupMocks({
      story: makeStory({ author_id: 'user-author' }),
      me: makeMe({ id: 'user-author' }),
    })
    render(<HalamanBox />)
    expect(screen.queryByTestId('btn-laporkan')).not.toBeInTheDocument()
  })

  // Req 9.5: "Laporkan" present for others' story
  it('shows "Laporkan" button when viewing another person\'s story', () => {
    setupMocks({
      story: makeStory({ author_id: 'user-author' }),
      me: makeMe({ id: 'different-user' }),
    })
    render(<HalamanBox />)
    expect(screen.getByTestId('btn-laporkan')).toBeInTheDocument()
  })

  // Req 9.6: "Salin link" copies and shows toast
  it('"Salin link" writes URL to clipboard and shows toast', async () => {
    const toastFn = vi.fn()
    mockUseToast.mockReturnValue({ toast: toastFn })
    // Also mock clipboard
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      writable: true,
      configurable: true,
    })

    setupMocks()
    // Re-apply toast mock after setupMocks
    mockUseToast.mockReturnValue({ toast: toastFn })

    render(<HalamanBox />)
    fireEvent.click(screen.getByRole('button', { name: /Salin link/i }))

    await waitFor(() => {
      expect(writeText).toHaveBeenCalled()
      expect(toastFn).toHaveBeenCalledWith('Link disalin', 'success')
    })
  })

  // Req 9.2: story info renders correctly
  it('renders story title', () => {
    setupMocks()
    render(<HalamanBox />)
    expect(screen.getByText('Judul Cerita Keren')).toBeInTheDocument()
  })

  it('renders author name', () => {
    setupMocks()
    render(<HalamanBox />)
    expect(screen.getByText('Penulis Asli')).toBeInTheDocument()
  })

  it('renders "Penulis Anonim" for anonymous story', () => {
    setupMocks({
      story: makeStory({ is_anonymous: true, author_id: null }),
    })
    render(<HalamanBox />)
    expect(screen.getAllByText('Penulis Anonim').length).toBeGreaterThan(0)
  })

  it('renders age badge', () => {
    setupMocks()
    render(<HalamanBox />)
    expect(screen.getByText('Semua Umur')).toBeInTheDocument()
  })

  it('renders genre chip', () => {
    setupMocks()
    render(<HalamanBox />)
    expect(screen.getByText('Romansa')).toBeInTheDocument()
  })

  it('renders "Belum ada penilaian" when avg_rating is null', () => {
    setupMocks({
      story: makeStory({
        stats: { view_count: 0, rating_sum: 0, rating_count: 0, message_count: 0, avg_rating: null },
      }),
    })
    render(<HalamanBox />)
    expect(screen.getByText('Belum ada penilaian')).toBeInTheDocument()
  })

  it('renders PDF reader component', () => {
    setupMocks()
    render(<HalamanBox />)
    expect(screen.getByTestId('pembaca-pdf')).toBeInTheDocument()
  })
})
