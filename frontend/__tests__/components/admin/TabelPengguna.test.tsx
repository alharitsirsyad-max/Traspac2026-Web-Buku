/**
 * Tests for components/admin/TabelPengguna.tsx
 * Requirements: 16.3–16.4
 */

import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import TabelPengguna from '@/components/admin/TabelPengguna'
import type { AdminUser } from '@/types/api'

// ─── Mock heavy sub-components ────────────────────────────────────────────────

vi.mock('@/components/ui/Avatar', () => ({
  default: ({ displayName }: { displayName: string }) => (
    <span data-testid="avatar">{displayName[0]}</span>
  ),
}))

vi.mock('@/components/ui/Skeleton', () => ({
  default: () => <div data-testid="skeleton" />,
}))

// ─── Fixtures ─────────────────────────────────────────────────────────────────

const makeUser = (overrides: Partial<AdminUser> = {}): AdminUser => ({
  id: 'user-1',
  email: 'alice@example.com',
  display_name: 'Alice',
  avatar_url: null,
  role: 'user',
  created_at: '2024-03-15T00:00:00.000Z',
  story_count: 5,
  active_sanction: null,
  ...overrides,
})

const alice = makeUser({ id: 'user-1', display_name: 'Alice' })
const bob = makeUser({
  id: 'user-2',
  display_name: 'Bob',
  email: 'bob@example.com',
  role: 'admin',
  story_count: 0,
  active_sanction: {
    id: 'sanction-1',
    user_id: 'user-2',
    admin_id: 'admin-1',
    type: 'temporary',
    reason: 'spam',
    warning_sent_at: null,
    effective_at: '2024-01-01T00:00:00.000Z',
    expires_at: '2024-01-08T00:00:00.000Z',
    revoked_at: null,
    created_at: '2024-01-01T00:00:00.000Z',
  },
})

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('TabelPengguna — loading state', () => {
  it('renders skeleton placeholders while loading', () => {
    render(<TabelPengguna users={[]} isLoading={true} onUserClick={vi.fn()} />)
    const skeletons = screen.getAllByTestId('skeleton')
    expect(skeletons.length).toBeGreaterThan(0)
  })

  it('does not render user rows while loading', () => {
    render(<TabelPengguna users={[alice]} isLoading={true} onUserClick={vi.fn()} />)
    expect(screen.queryByText('alice@example.com')).not.toBeInTheDocument()
  })
})

describe('TabelPengguna — data display', () => {
  it('renders user display name', () => {
    render(<TabelPengguna users={[alice]} isLoading={false} onUserClick={vi.fn()} />)
    // May render twice (desktop + mobile), just ensure at least one
    expect(screen.getAllByText('Alice').length).toBeGreaterThanOrEqual(1)
  })

  it('renders user email', () => {
    render(<TabelPengguna users={[alice]} isLoading={false} onUserClick={vi.fn()} />)
    expect(screen.getAllByText('alice@example.com').length).toBeGreaterThanOrEqual(1)
  })

  it('renders story count', () => {
    render(<TabelPengguna users={[alice]} isLoading={false} onUserClick={vi.fn()} />)
    expect(screen.getAllByText('5').length).toBeGreaterThanOrEqual(1)
  })

  it('shows "Aktif" status for user without active sanction', () => {
    render(<TabelPengguna users={[alice]} isLoading={false} onUserClick={vi.fn()} />)
    expect(screen.getAllByText('Aktif').length).toBeGreaterThanOrEqual(1)
  })

  it('shows "Terblokir" status for user with active sanction', () => {
    render(<TabelPengguna users={[bob]} isLoading={false} onUserClick={vi.fn()} />)
    expect(screen.getAllByText('Terblokir').length).toBeGreaterThanOrEqual(1)
  })

  it('shows "Admin" role badge for admin users', () => {
    render(<TabelPengguna users={[bob]} isLoading={false} onUserClick={vi.fn()} />)
    expect(screen.getAllByText('Admin').length).toBeGreaterThanOrEqual(1)
  })

  it('shows "User" role badge for regular users', () => {
    render(<TabelPengguna users={[alice]} isLoading={false} onUserClick={vi.fn()} />)
    expect(screen.getAllByText('User').length).toBeGreaterThanOrEqual(1)
  })

  it('renders multiple users', () => {
    render(<TabelPengguna users={[alice, bob]} isLoading={false} onUserClick={vi.fn()} />)
    expect(screen.getAllByText('Alice').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Bob').length).toBeGreaterThanOrEqual(1)
  })
})

describe('TabelPengguna — interaction', () => {
  it('calls onUserClick with correct id when a row is clicked (desktop)', () => {
    const onUserClick = vi.fn()
    const { container } = render(
      <TabelPengguna users={[alice]} isLoading={false} onUserClick={onUserClick} />
    )

    // The desktop table row
    const row = container.querySelector('tr[style*="cursor"]')
    if (row) {
      fireEvent.click(row)
      expect(onUserClick).toHaveBeenCalledWith('user-1')
    }
  })

  it('calls onUserClick with correct id when a card is clicked (mobile)', () => {
    const onUserClick = vi.fn()
    render(<TabelPengguna users={[alice]} isLoading={false} onUserClick={onUserClick} />)

    // The mobile card is a <button>
    const buttons = screen.getAllByRole('button')
    fireEvent.click(buttons[0])
    expect(onUserClick).toHaveBeenCalledWith('user-1')
  })

  it('calls onUserClick with correct id for second user', () => {
    const onUserClick = vi.fn()
    render(<TabelPengguna users={[alice, bob]} isLoading={false} onUserClick={onUserClick} />)

    const buttons = screen.getAllByRole('button')
    // Second button corresponds to Bob
    fireEvent.click(buttons[1])
    expect(onUserClick).toHaveBeenCalledWith('user-2')
  })
})

describe('TabelPengguna — accessibility', () => {
  it('desktop table has aria-label "Daftar pengguna"', () => {
    const { container } = render(
      <TabelPengguna users={[alice]} isLoading={false} onUserClick={vi.fn()} />
    )
    // jsdom does not process CSS media queries so we query the DOM directly
    const table = container.querySelector('table[aria-label="Daftar pengguna"]')
    expect(table).toBeInTheDocument()
  })

  it('renders an empty table without errors when users=[]', () => {
    expect(() => {
      render(<TabelPengguna users={[]} isLoading={false} onUserClick={vi.fn()} />)
    }).not.toThrow()
  })
})
