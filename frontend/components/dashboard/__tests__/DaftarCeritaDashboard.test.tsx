/**
 * Tests for DaftarCeritaDashboard component
 * Requirements: 13.7–13.9
 */

import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import DaftarCeritaDashboard from '@/components/dashboard/DaftarCeritaDashboard'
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

const mockAddToast = vi.fn()
vi.mock('@/components/ui/ToastProvider', () => ({
  useToast: () => ({ addToast: mockAddToast }),
}))

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const STORY_FIXTURE: StoryDashboard = {
  id: 'story-1',
  public_id: 'abc123',
  title: 'Cerita Test',
  is_anonymous: false,
  author_id: 'user-1',
  author: { display_name: 'Penulis', avatar_url: null },
  age_rating: { id: 1, label: 'Semua Umur' },
  genres: [{ id: 1, name: 'Romansa' }],
  stats: {
    view_count: 50,
    rating_sum: 20,
    rating_count: 5,
    message_count: 2,
    avg_rating: 4.0,
  },
  status: 'active',
  created_at: '2024-01-01T00:00:00Z',
  unread_message_count: 0,
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('DaftarCeritaDashboard', () => {
  it('renders stories list when stories are provided', () => {
    render(
      <DaftarCeritaDashboard
        stories={[STORY_FIXTURE]}
        isLoading={false}
        onUpload={vi.fn()}
      />
    )
    expect(screen.getByText('Cerita Test')).toBeTruthy()
  })

  it('shows empty state text when stories array is empty', () => {
    render(
      <DaftarCeritaDashboard
        stories={[]}
        isLoading={false}
        onUpload={vi.fn()}
      />
    )
    expect(screen.getByText('Kamu belum mengunggah cerita.')).toBeTruthy()
  })

  it('shows "Unggah cerita" button above list', () => {
    render(
      <DaftarCeritaDashboard
        stories={[STORY_FIXTURE]}
        isLoading={false}
        onUpload={vi.fn()}
      />
    )
    expect(screen.getByRole('button', { name: /unggah cerita/i })).toBeTruthy()
  })

  it('shows "Unggah cerita" button in empty state', () => {
    render(
      <DaftarCeritaDashboard
        stories={[]}
        isLoading={false}
        onUpload={vi.fn()}
      />
    )
    expect(screen.getByRole('button', { name: /unggah cerita/i })).toBeTruthy()
  })

  it('renders multiple story cards', () => {
    const second: StoryDashboard = {
      ...STORY_FIXTURE,
      id: 'story-2',
      public_id: 'def456',
      title: 'Cerita Kedua',
    }
    render(
      <DaftarCeritaDashboard
        stories={[STORY_FIXTURE, second]}
        isLoading={false}
        onUpload={vi.fn()}
      />
    )
    expect(screen.getByText('Cerita Test')).toBeTruthy()
    expect(screen.getByText('Cerita Kedua')).toBeTruthy()
  })

  it('shows skeleton placeholders when isLoading is true', () => {
    render(
      <DaftarCeritaDashboard
        stories={[]}
        isLoading={true}
        onUpload={vi.fn()}
      />
    )
    // No story titles visible during loading
    expect(screen.queryByText('Cerita Test')).toBeNull()
    // No empty state text either
    expect(screen.queryByText('Kamu belum mengunggah cerita.')).toBeNull()
  })
})
