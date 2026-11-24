/**
 * Tests for KartuCeritaKompak component
 * Requirements: 13.7–13.9
 */

import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import KartuCeritaKompak from '@/components/dashboard/KartuCeritaKompak'
import type { StoryDashboard } from '@/types/api'

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

vi.mock('@/lib/api', () => ({
  api: { delete: vi.fn() },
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

// Mock ToastProvider / useToast
const mockAddToast = vi.fn()
vi.mock('@/components/ui/ToastProvider', () => ({
  useToast: () => ({ addToast: mockAddToast }),
}))

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const BASE_STORY: StoryDashboard = {
  id: 'story-1',
  public_id: 'abc123',
  title: 'Cerita Pertama',
  is_anonymous: false,
  author_id: 'user-1',
  author: { display_name: 'Penulis Satu', avatar_url: null },
  age_rating: { id: 1, label: 'Semua Umur' },
  genres: [{ id: 1, name: 'Romansa' }],
  stats: {
    view_count: 100,
    rating_sum: 45,
    rating_count: 10,
    message_count: 5,
    avg_rating: 4.5,
  },
  status: 'active',
  created_at: '2024-01-01T00:00:00Z',
  unread_message_count: 0,
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('KartuCeritaKompak', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders story title', () => {
    render(
      <KartuCeritaKompak story={BASE_STORY} onDeleted={vi.fn()} />
    )
    expect(screen.getByText('Cerita Pertama')).toBeTruthy()
  })

  it('renders view_count stat', () => {
    render(<KartuCeritaKompak story={BASE_STORY} onDeleted={vi.fn()} />)
    expect(screen.getByText('100')).toBeTruthy()
  })

  it('renders avg_rating when present', () => {
    render(<KartuCeritaKompak story={BASE_STORY} onDeleted={vi.fn()} />)
    expect(screen.getByText('4.5')).toBeTruthy()
  })

  it('renders rating_count', () => {
    render(<KartuCeritaKompak story={BASE_STORY} onDeleted={vi.fn()} />)
    expect(screen.getByText('10 penilai')).toBeTruthy()
  })

  it('renders "Belum ada penilaian" when avg_rating is null', () => {
    const story: StoryDashboard = {
      ...BASE_STORY,
      stats: { ...BASE_STORY.stats, avg_rating: null, rating_count: 0 },
    }
    render(<KartuCeritaKompak story={story} onDeleted={vi.fn()} />)
    expect(screen.getByText('Belum ada penilaian')).toBeTruthy()
  })

  it('does NOT show unread badge when unread_message_count is 0', () => {
    render(<KartuCeritaKompak story={BASE_STORY} onDeleted={vi.fn()} />)
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('shows unread badge with count when unread_message_count > 0', () => {
    const story: StoryDashboard = { ...BASE_STORY, unread_message_count: 3 }
    render(<KartuCeritaKompak story={story} onDeleted={vi.fn()} />)
    const badge = screen.getByRole('status')
    expect(badge).toBeTruthy()
    expect(badge.textContent).toBe('3')
  })

  it('does NOT show status overlay for active stories', () => {
    render(<KartuCeritaKompak story={BASE_STORY} onDeleted={vi.fn()} />)
    expect(screen.queryByText('Disembunyikan')).toBeNull()
    expect(screen.queryByText('Dihapus moderator')).toBeNull()
  })

  it('shows "Disembunyikan" overlay for hidden stories', () => {
    const story: StoryDashboard = { ...BASE_STORY, status: 'hidden' }
    render(<KartuCeritaKompak story={story} onDeleted={vi.fn()} />)
    expect(screen.getByText('Disembunyikan')).toBeTruthy()
  })

  it('shows "Dihapus moderator" overlay for removed stories', () => {
    const story: StoryDashboard = { ...BASE_STORY, status: 'removed' }
    render(<KartuCeritaKompak story={story} onDeleted={vi.fn()} />)
    expect(screen.getByText('Dihapus moderator')).toBeTruthy()
  })

  it('renders Buka link pointing to /cerita/:publicId', () => {
    render(<KartuCeritaKompak story={BASE_STORY} onDeleted={vi.fn()} />)
    const link = screen.getByRole('link', { name: /buka/i })
    expect(link.getAttribute('href')).toBe('/cerita/abc123')
  })

  it('opens confirm dialog when Hapus button is clicked', () => {
    render(<KartuCeritaKompak story={BASE_STORY} onDeleted={vi.fn()} />)
    const hapusBtn = screen.getByRole('button', { name: /hapus/i })
    fireEvent.click(hapusBtn)
    expect(screen.getByText('Hapus cerita ini?')).toBeTruthy()
  })

  it('closes confirm dialog when Batal is clicked', () => {
    render(<KartuCeritaKompak story={BASE_STORY} onDeleted={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: /hapus/i }))
    expect(screen.getByText('Hapus cerita ini?')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: /batal/i }))
    expect(screen.queryByText('Hapus cerita ini?')).toBeNull()
  })

  it('calls DELETE /stories/:id and onDeleted on confirm', async () => {
    const { api } = await import('@/lib/api')
    vi.mocked(api.delete).mockResolvedValueOnce({ data: {} })

    const onDeleted = vi.fn()
    render(<KartuCeritaKompak story={BASE_STORY} onDeleted={onDeleted} />)

    fireEvent.click(screen.getByRole('button', { name: /hapus/i }))
    fireEvent.click(screen.getByRole('button', { name: /ya, hapus/i }))

    await waitFor(() => {
      expect(vi.mocked(api.delete)).toHaveBeenCalledWith('/stories/story-1')
    })
    await waitFor(() => {
      expect(onDeleted).toHaveBeenCalledWith('story-1')
    })
  })
})
