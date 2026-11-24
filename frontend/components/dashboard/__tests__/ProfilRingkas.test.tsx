/**
 * Tests for ProfilRingkas component
 * Requirements: 13.2
 */

import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import ProfilRingkas from '@/components/dashboard/ProfilRingkas'
import type { Me } from '@/types/api'

// ModalUbahProfil is heavy (file I/O, API calls) — stub it so we can test
// ProfilRingkas in isolation without full modal rendering.
vi.mock('@/components/dashboard/ModalUbahProfil', () => ({
  default: ({ open, onClose }: { open: boolean; onClose: () => void }) =>
    open ? (
      <div data-testid="modal-ubah-profil">
        <button onClick={onClose}>Tutup</button>
      </div>
    ) : null,
}))

const ME_FIXTURE: Me = {
  id: 'user-123',
  email: 'test@example.com',
  display_name: 'Budi Santoso',
  bio: 'Penulis cerita anak',
  avatar_url: null,
  role: 'user',
}

describe('ProfilRingkas', () => {
  const onProfileUpdated = vi.fn()

  beforeEach(() => {
    onProfileUpdated.mockClear()
  })

  it('renders avatar, display name, and bio', () => {
    render(<ProfilRingkas me={ME_FIXTURE} onProfileUpdated={onProfileUpdated} />)

    // Avatar renders — check by aria-label (fallback shows user initials)
    expect(screen.getByRole('img', { name: 'Budi Santoso' })).toBeTruthy()
    // Display name
    expect(screen.getByText('Budi Santoso')).toBeTruthy()
    // Bio
    expect(screen.getByText('Penulis cerita anak')).toBeTruthy()
  })

  it('renders "Ubah profil" button', () => {
    render(<ProfilRingkas me={ME_FIXTURE} onProfileUpdated={onProfileUpdated} />)

    expect(screen.getByRole('button', { name: 'Ubah profil' })).toBeTruthy()
  })

  it('does not show bio paragraph when bio is empty', () => {
    const me: Me = { ...ME_FIXTURE, bio: '' }
    render(<ProfilRingkas me={me} onProfileUpdated={onProfileUpdated} />)

    // No bio text node — the paragraph should not be in the DOM
    expect(screen.queryByText('Penulis cerita anak')).toBeNull()
  })

  it('opens ModalUbahProfil when "Ubah profil" is clicked', () => {
    render(<ProfilRingkas me={ME_FIXTURE} onProfileUpdated={onProfileUpdated} />)

    expect(screen.queryByTestId('modal-ubah-profil')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Ubah profil' }))

    expect(screen.getByTestId('modal-ubah-profil')).toBeTruthy()
  })

  it('closes modal when onClose is triggered', () => {
    render(<ProfilRingkas me={ME_FIXTURE} onProfileUpdated={onProfileUpdated} />)

    fireEvent.click(screen.getByRole('button', { name: 'Ubah profil' }))
    expect(screen.getByTestId('modal-ubah-profil')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Tutup' }))
    expect(screen.queryByTestId('modal-ubah-profil')).toBeNull()
  })

  it('renders with an avatar image URL when provided', () => {
    const me: Me = { ...ME_FIXTURE, avatar_url: 'https://example.com/avatar.jpg' }
    render(<ProfilRingkas me={me} onProfileUpdated={onProfileUpdated} />)

    const img = screen.getByRole('img', { name: 'Budi Santoso' })
    expect(img.tagName.toLowerCase()).toBe('img')
    expect((img as HTMLImageElement).src).toBe('https://example.com/avatar.jpg')
  })
})
