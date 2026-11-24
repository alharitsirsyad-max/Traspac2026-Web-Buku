/**
 * Tests for components/admin/DetailPengguna.tsx
 * Requirements: 16.4–16.7
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { DetailPengguna, DetailPenggunaSkeleton } from '@/components/admin/DetailPengguna'
import type { AdminUserDetail, Sanction } from '@/types/api'

// ── Mocks ──────────────────────────────────────────────────────────────────────

vi.mock('@/components/ui/Avatar', () => ({
  default: ({ name }: { name: string }) => <span data-testid="avatar">{name[0]}</span>,
}))

vi.mock('@/components/ui/Badge', () => ({
  default: ({ value, variant }: { value?: string; variant: string }) => (
    <span data-testid={`badge-${variant}`}>{value ?? variant}</span>
  ),
}))

vi.mock('@/components/ui/Skeleton', () => ({
  default: () => <div data-testid="skeleton" />,
}))

vi.mock('@/lib/genres', () => ({
  getSpineColor: () => 'abu',
}))

// ── Fixtures ───────────────────────────────────────────────────────────────────

function makeSanction(overrides: Partial<Sanction> = {}): Sanction {
  return {
    id: 'sanction-1',
    user_id: 'user-1',
    admin_id: 'admin-99',
    type: 'temporary',
    reason: 'Pelanggaran aturan komunitas',
    warning_sent_at: '2024-01-01T00:00:00Z',
    effective_at: '2099-12-31T00:00:00Z', // far future = pending
    expires_at: '2100-01-07T00:00:00Z',
    revoked_at: null,
    created_at: '2024-01-01T00:00:00Z',
    ...overrides,
  }
}

function makeUser(overrides: Partial<AdminUserDetail> = {}): AdminUserDetail {
  return {
    id: 'user-1',
    email: 'alice@example.com',
    display_name: 'Alice',
    bio: 'Penulis cerita fiksi ilmiah.',
    avatar_url: null,
    role: 'user',
    created_at: '2024-01-01T00:00:00Z',
    story_count: 2,
    active_sanction: null,
    sanctions: [],
    stories: [],
    ...overrides,
  }
}

// ── Tests ──────────────────────────────────────────────────────────────────────

describe('DetailPenggunaSkeleton', () => {
  it('renders skeleton placeholders', () => {
    render(<DetailPenggunaSkeleton />)
    expect(screen.getAllByTestId('skeleton').length).toBeGreaterThan(0)
  })
})

describe('DetailPengguna — profil', () => {
  const onBlockClick = vi.fn()
  const onRevokeSanction = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('displays user display name and email', () => {
    render(
      <DetailPengguna
        user={makeUser()}
        currentAdminId="admin-99"
        onBlockClick={onBlockClick}
        onRevokeSanction={onRevokeSanction}
      />
    )
    expect(screen.getByText('Alice')).toBeInTheDocument()
    expect(screen.getByText('alice@example.com')).toBeInTheDocument()
  })

  it('displays bio when present', () => {
    render(
      <DetailPengguna
        user={makeUser({ bio: 'Penulis cerita fiksi ilmiah.' })}
        currentAdminId="admin-99"
        onBlockClick={onBlockClick}
        onRevokeSanction={onRevokeSanction}
      />
    )
    expect(screen.getByText('Penulis cerita fiksi ilmiah.')).toBeInTheDocument()
  })

  it('shows story count', () => {
    render(
      <DetailPengguna
        user={makeUser({ story_count: 7 })}
        currentAdminId="admin-99"
        onBlockClick={onBlockClick}
        onRevokeSanction={onRevokeSanction}
      />
    )
    expect(screen.getByText('7')).toBeInTheDocument()
  })
})

describe('DetailPengguna — blokir button visibility', () => {
  const onBlockClick = vi.fn()
  const onRevokeSanction = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows blokir button when viewing another user', () => {
    render(
      <DetailPengguna
        user={makeUser({ id: 'user-1', role: 'user' })}
        currentAdminId="admin-99"
        onBlockClick={onBlockClick}
        onRevokeSanction={onRevokeSanction}
      />
    )
    expect(screen.getByRole('button', { name: /Blokir pengguna/i })).toBeInTheDocument()
  })

  it('hides blokir button when viewing own profile (isSelf)', () => {
    render(
      <DetailPengguna
        user={makeUser({ id: 'admin-99', role: 'user' })}
        currentAdminId="admin-99"
        onBlockClick={onBlockClick}
        onRevokeSanction={onRevokeSanction}
      />
    )
    expect(screen.queryByRole('button', { name: /Blokir pengguna/i })).toBeNull()
  })

  it('hides blokir button when target is an admin (Req 16.5)', () => {
    render(
      <DetailPengguna
        user={makeUser({ id: 'other-admin', role: 'admin' })}
        currentAdminId="admin-99"
        onBlockClick={onBlockClick}
        onRevokeSanction={onRevokeSanction}
      />
    )
    expect(screen.queryByRole('button', { name: /Blokir pengguna/i })).toBeNull()
  })

  it('calls onBlockClick when blokir button is clicked', () => {
    render(
      <DetailPengguna
        user={makeUser({ id: 'user-1', role: 'user' })}
        currentAdminId="admin-99"
        onBlockClick={onBlockClick}
        onRevokeSanction={onRevokeSanction}
      />
    )
    fireEvent.click(screen.getByRole('button', { name: /Blokir pengguna/i }))
    expect(onBlockClick).toHaveBeenCalledOnce()
  })
})

describe('DetailPengguna — riwayat sanksi', () => {
  const onBlockClick = vi.fn()
  const onRevokeSanction = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows empty state when no sanctions', () => {
    render(
      <DetailPengguna
        user={makeUser({ sanctions: [] })}
        currentAdminId="admin-99"
        onBlockClick={onBlockClick}
        onRevokeSanction={onRevokeSanction}
      />
    )
    expect(screen.getByText('Belum ada sanksi.')).toBeInTheDocument()
  })

  it('renders sanction reason', () => {
    const sanction = makeSanction({ reason: 'Spam berulang' })
    render(
      <DetailPengguna
        user={makeUser({ sanctions: [sanction] })}
        currentAdminId="admin-99"
        onBlockClick={onBlockClick}
        onRevokeSanction={onRevokeSanction}
      />
    )
    expect(screen.getByText('Spam berulang')).toBeInTheDocument()
  })

  it('shows "Batalkan sanksi" button for a pending sanction', () => {
    const pendingSanction = makeSanction({
      effective_at: '2099-12-31T00:00:00Z',
      revoked_at: null,
    })
    render(
      <DetailPengguna
        user={makeUser({ sanctions: [pendingSanction] })}
        currentAdminId="admin-99"
        onBlockClick={onBlockClick}
        onRevokeSanction={onRevokeSanction}
      />
    )
    expect(screen.getByRole('button', { name: /Batalkan sanksi/i })).toBeInTheDocument()
  })

  it('does not show "Batalkan sanksi" button for a revoked sanction', () => {
    const revokedSanction = makeSanction({
      revoked_at: '2024-01-02T00:00:00Z',
    })
    render(
      <DetailPengguna
        user={makeUser({ sanctions: [revokedSanction] })}
        currentAdminId="admin-99"
        onBlockClick={onBlockClick}
        onRevokeSanction={onRevokeSanction}
      />
    )
    expect(screen.queryByRole('button', { name: /Batalkan sanksi/i })).toBeNull()
  })

  it('shows confirmation buttons when "Batalkan sanksi" is clicked', () => {
    const pendingSanction = makeSanction({ effective_at: '2099-12-31T00:00:00Z' })
    render(
      <DetailPengguna
        user={makeUser({ sanctions: [pendingSanction] })}
        currentAdminId="admin-99"
        onBlockClick={onBlockClick}
        onRevokeSanction={onRevokeSanction}
      />
    )

    fireEvent.click(screen.getByRole('button', { name: /Batalkan sanksi/i }))

    expect(screen.getByRole('button', { name: /Ya, batalkan/i })).toBeInTheDocument()
    // "Batal" button text — exact match to avoid matching "Ya, batalkan"
    expect(screen.getByRole('button', { name: 'Batal' })).toBeInTheDocument()
  })

  it('calls onRevokeSanction with sanction id on confirm (Req 16.7)', async () => {
    onRevokeSanction.mockResolvedValue(undefined)
    const pendingSanction = makeSanction({ id: 'sanction-abc', effective_at: '2099-12-31T00:00:00Z' })

    render(
      <DetailPengguna
        user={makeUser({ sanctions: [pendingSanction] })}
        currentAdminId="admin-99"
        onBlockClick={onBlockClick}
        onRevokeSanction={onRevokeSanction}
      />
    )

    fireEvent.click(screen.getByRole('button', { name: /Batalkan sanksi/i }))
    fireEvent.click(screen.getByRole('button', { name: /Ya, batalkan/i }))

    await waitFor(() => {
      expect(onRevokeSanction).toHaveBeenCalledWith('sanction-abc')
    })
  })

  it('cancels confirmation when "Batal" is clicked', () => {
    const pendingSanction = makeSanction({ effective_at: '2099-12-31T00:00:00Z' })
    render(
      <DetailPengguna
        user={makeUser({ sanctions: [pendingSanction] })}
        currentAdminId="admin-99"
        onBlockClick={onBlockClick}
        onRevokeSanction={onRevokeSanction}
      />
    )

    fireEvent.click(screen.getByRole('button', { name: /Batalkan sanksi/i }))
    expect(screen.getByRole('button', { name: /Ya, batalkan/i })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Batal' }))
    expect(screen.queryByRole('button', { name: /Ya, batalkan/i })).toBeNull()
    // Original button is back
    expect(screen.getByRole('button', { name: /Batalkan sanksi/i })).toBeInTheDocument()
  })
})

describe('DetailPengguna — daftar cerita', () => {
  const onBlockClick = vi.fn()
  const onRevokeSanction = vi.fn()

  it('shows empty state when no stories', () => {
    render(
      <DetailPengguna
        user={makeUser({ stories: [] })}
        currentAdminId="admin-99"
        onBlockClick={onBlockClick}
        onRevokeSanction={onRevokeSanction}
      />
    )
    expect(screen.getByText(/belum mengunggah cerita/i)).toBeInTheDocument()
  })

  it('renders story titles with links', () => {
    const story = {
      id: 'story-1',
      public_id: 'xyz123',
      title: 'Cerita Luar Biasa',
      is_anonymous: false,
      author_id: 'user-1',
      author: { display_name: 'Alice', avatar_url: null },
      age_rating: { id: 1, label: 'Semua Umur' },
      genres: [],
      stats: { view_count: 0, rating_sum: 0, rating_count: 0, message_count: 0, avg_rating: null },
      status: 'active' as const,
      created_at: '2024-01-01T00:00:00Z',
    }

    render(
      <DetailPengguna
        user={makeUser({ stories: [story] })}
        currentAdminId="admin-99"
        onBlockClick={onBlockClick}
        onRevokeSanction={onRevokeSanction}
      />
    )

    const link = screen.getByRole('link', { name: 'Cerita Luar Biasa' })
    expect(link).toBeInTheDocument()
    expect(link).toHaveAttribute('href', '/cerita/xyz123')
  })
})
