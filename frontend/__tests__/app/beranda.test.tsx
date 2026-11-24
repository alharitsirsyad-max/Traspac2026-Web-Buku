/**
 * Tests for Beranda page (Requirements 8.1–8.5)
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import type { Story, Genre, AgeRating } from '@/types/api'

// ─── Mocks ───────────────────────────────────────────────────────────────────

vi.mock('@/hooks/useStories', () => ({
  useStories: vi.fn(),
}))

vi.mock('swr', () => ({
  default: vi.fn(),
}))

vi.mock('@/lib/api', () => ({
  api: { get: vi.fn() },
}))

// ─── Imports after mocks ──────────────────────────────────────────────────────

import useSWR from 'swr'
import { useStories } from '@/hooks/useStories'
import BerandaPage from '@/app/(main)/page'

const mockUseStories = vi.mocked(useStories)
const mockUseSWR = vi.mocked(useSWR)

// ─── Test data ────────────────────────────────────────────────────────────────

function makeStory(overrides?: Partial<Story>): Story {
  return {
    id: 'story-1',
    public_id: 'pub-1',
    title: 'Cerita Pertama',
    is_anonymous: false,
    author_id: 'user-1',
    author: { display_name: 'Penulis Satu', avatar_url: null },
    age_rating: { id: 1, label: 'Semua Umur' },
    genres: [{ id: 1, name: 'Romansa' }],
    stats: { view_count: 10, rating_sum: 40, rating_count: 4, message_count: 2, avg_rating: 10 },
    status: 'active',
    created_at: '2024-01-01T00:00:00Z',
    ...overrides,
  }
}

const story1 = makeStory({ id: 's1', title: 'Cerita Pertama' })
const story2 = makeStory({ id: 's2', title: 'Cerita Kedua' })

const mockGenres: Genre[] = [
  { id: 1, name: 'Romansa' },
  { id: 2, name: 'Fantasi' },
]

const mockAgeRatings: AgeRating[] = [
  { id: 1, label: 'Semua Umur' },
  { id: 2, label: '13+' },
  { id: 3, label: '17+' },
]

// ─── Helpers ─────────────────────────────────────────────────────────────────

/**
 * Setup default mocks: static data loaded, stories loaded, no loading.
 */
function setupDefaults({
  stories = [story1, story2],
  isLoading = false,
  isLoadingMore = false,
  hasMore = false,
  error = undefined as unknown,
  loadMore = vi.fn(),
} = {}) {
  mockUseStories.mockReturnValue({
    stories,
    nextCursor: hasMore ? 'cursor-next' : null,
    isLoading,
    isLoadingMore,
    error,
    loadMore,
    hasMore,
  })

  // SWR returns genres on first call, age ratings on second call
  let callCount = 0
  mockUseSWR.mockImplementation((_key, _fetcher, _opts) => {
    callCount++
    if (callCount === 1) {
      return { data: mockGenres, isLoading: false, error: undefined } as ReturnType<typeof useSWR>
    }
    return { data: mockAgeRatings, isLoading: false, error: undefined } as ReturnType<typeof useSWR>
  })
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('Beranda (/)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders "Cerita terbaru" heading (Req 8.1)', () => {
    setupDefaults()
    render(<BerandaPage />)
    expect(screen.getByRole('heading', { name: /Cerita terbaru/i })).toBeInTheDocument()
  })

  it('renders search input (Req 8.1)', () => {
    setupDefaults()
    render(<BerandaPage />)
    expect(screen.getByRole('searchbox', { name: /Cari cerita/i })).toBeInTheDocument()
  })

  it('renders genre chips from API (Req 8.1)', () => {
    setupDefaults()
    render(<BerandaPage />)
    // Multiple 'Romansa' elements exist (filter chip + story cards), use getAllByText
    expect(screen.getAllByText('Romansa').length).toBeGreaterThan(0)
    expect(screen.getByRole('checkbox', { name: 'Romansa' })).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: 'Fantasi' })).toBeInTheDocument()
  })

  it('renders sort buttons (Req 8.1)', () => {
    setupDefaults()
    render(<BerandaPage />)
    expect(screen.getByRole('button', { name: 'Terbaru' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Rating tertinggi' })).toBeInTheDocument()
  })

  it('shows skeleton cards while loading (Req 8.4)', () => {
    setupDefaults({ isLoading: true, stories: [] })
    render(<BerandaPage />)
    // Skeletons render with aria-hidden — look for story grid content absence
    expect(screen.queryByText('Cerita Pertama')).not.toBeInTheDocument()
  })

  it('shows story cards when data loads (Req 8.2)', () => {
    setupDefaults()
    render(<BerandaPage />)
    expect(screen.getByText('Cerita Pertama')).toBeInTheDocument()
    expect(screen.getByText('Cerita Kedua')).toBeInTheDocument()
  })

  it('links story cards to /cerita/:publicId (Req 8.10)', () => {
    setupDefaults()
    render(<BerandaPage />)
    const link = screen.getByText('Cerita Pertama').closest('a')
    expect(link).toHaveAttribute('href', '/cerita/pub-1')
  })

  it('shows empty state when no stories match (Req 8.6)', () => {
    setupDefaults({ stories: [] })
    render(<BerandaPage />)
    expect(
      screen.getByText('Belum ada cerita yang cocok. Coba ubah filter.')
    ).toBeInTheDocument()
  })

  it('shows "Reset filter" button in empty state when filters are active (Req 8.6)', () => {
    setupDefaults({ stories: [] })
    render(<BerandaPage />)

    // Activate a filter first
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'xyz' } })

    // Now empty state shows reset button
    expect(screen.getByRole('button', { name: /Reset filter/i })).toBeInTheDocument()
  })

  it('does not show "Reset filter" button when no filters are active', () => {
    setupDefaults({ stories: [] })
    render(<BerandaPage />)
    expect(screen.queryByRole('button', { name: /Reset filter/i })).not.toBeInTheDocument()
  })

  it('"Reset filter" resets all filters (Req 8.7)', () => {
    setupDefaults({ stories: [] })
    render(<BerandaPage />)

    // Set a search query
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'xyz' } })
    expect((screen.getByRole('searchbox') as HTMLInputElement).value).toBe('xyz')

    // Click reset
    fireEvent.click(screen.getByRole('button', { name: /Reset filter/i }))
    expect((screen.getByRole('searchbox') as HTMLInputElement).value).toBe('')
  })

  it('shows "Muat lebih banyak" button when hasMore is true (Req 8.5)', () => {
    setupDefaults({ hasMore: true })
    render(<BerandaPage />)
    expect(screen.getByRole('button', { name: /Muat lebih banyak/i })).toBeInTheDocument()
  })

  it('does not show "Muat lebih banyak" when hasMore is false', () => {
    setupDefaults({ hasMore: false })
    render(<BerandaPage />)
    expect(screen.queryByRole('button', { name: /Muat lebih banyak/i })).not.toBeInTheDocument()
  })

  it('"Muat lebih banyak" calls loadMore (Req 8.5)', () => {
    const loadMore = vi.fn()
    setupDefaults({ hasMore: true, loadMore })
    render(<BerandaPage />)
    fireEvent.click(screen.getByRole('button', { name: /Muat lebih banyak/i }))
    expect(loadMore).toHaveBeenCalledOnce()
  })

  it('"Muat lebih banyak" shows loading state while loading more', () => {
    setupDefaults({ hasMore: true, isLoadingMore: true })
    render(<BerandaPage />)
    // Button is disabled while loading
    const btn = screen.getByRole('button', { name: /Muat lebih banyak/i })
    expect(btn).toBeDisabled()
  })

  it('genre chip toggles selected state on click', () => {
    setupDefaults()
    render(<BerandaPage />)
    const romansaChip = screen.getByRole('checkbox', { name: 'Romansa' })
    expect(romansaChip).toHaveAttribute('aria-checked', 'false')
    fireEvent.click(romansaChip)
    expect(romansaChip).toHaveAttribute('aria-checked', 'true')
  })

  it('sort "Rating tertinggi" button changes sort when clicked', () => {
    setupDefaults()
    render(<BerandaPage />)
    const topRatedBtn = screen.getByRole('button', { name: 'Rating tertinggi' })
    expect(topRatedBtn).toHaveAttribute('aria-pressed', 'false')
    fireEvent.click(topRatedBtn)
    expect(topRatedBtn).toHaveAttribute('aria-pressed', 'true')
  })

  it('sort "Terbaru" is active by default', () => {
    setupDefaults()
    render(<BerandaPage />)
    expect(screen.getByRole('button', { name: 'Terbaru' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Rating tertinggi' })).toHaveAttribute('aria-pressed', 'false')
  })

  it('shows error banner when fetch fails', () => {
    setupDefaults({ error: new Error('Network error'), stories: [] })
    render(<BerandaPage />)
    expect(screen.getByRole('alert')).toBeInTheDocument()
  })

  it('passes q filter to useStories when search changes', async () => {
    setupDefaults()
    render(<BerandaPage />)
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'petualangan' } })

    await waitFor(() => {
      const lastCall = mockUseStories.mock.calls[mockUseStories.mock.calls.length - 1][0]
      expect(lastCall).toMatchObject({ q: 'petualangan' })
    })
  })

  it('passes sort filter to useStories when changed', async () => {
    setupDefaults()
    render(<BerandaPage />)
    fireEvent.click(screen.getByRole('button', { name: 'Rating tertinggi' }))

    await waitFor(() => {
      const lastCall = mockUseStories.mock.calls[mockUseStories.mock.calls.length - 1][0]
      expect(lastCall).toMatchObject({ sort: 'top_rated' })
    })
  })
})
