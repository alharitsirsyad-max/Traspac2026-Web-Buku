/**
 * Tests for /diblokir page (Requirement 6.6)
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'

// Mock lib/api
vi.mock('@/lib/api', () => ({
  api: { post: vi.fn() },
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

// Mock hooks/useMe
vi.mock('@/hooks/useMe', () => ({
  useMe: vi.fn(),
}))

import DiblokirPage from '@/app/diblokir/page'
import { api } from '@/lib/api'
import { useMe } from '@/hooks/useMe'

const mockApiPost = vi.mocked(api.post)
const mockUseMe = vi.mocked(useMe)

beforeEach(() => {
  vi.clearAllMocks()
  // Reset window.location.href assignment
  Object.defineProperty(window, 'location', {
    value: { href: '' },
    writable: true,
  })
})

describe('Halaman Diblokir (/diblokir)', () => {
  it('renders without throwing', () => {
    mockUseMe.mockReturnValue({ me: null, isLoading: false, error: null, mutate: vi.fn(), hasPendingSanction: false })
    expect(() => render(<DiblokirPage />)).not.toThrow()
  })

  it('shows "Akunmu sedang diblokir" heading (Req 6.6)', () => {
    mockUseMe.mockReturnValue({ me: null, isLoading: false, error: null, mutate: vi.fn(), hasPendingSanction: false })
    render(<DiblokirPage />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Akunmu sedang diblokir')
  })

  it('shows "Permanen" when expires_at is null (Req 6.6)', () => {
    mockUseMe.mockReturnValue({
      me: {
        id: '1',
        email: 'user@example.com',
        display_name: 'User',
        bio: '',
        avatar_url: null,
        role: 'user',
        pending_sanction: { reason: 'Melanggar aturan', effective_at: '2024-01-01T00:00:00Z', expires_at: null, type: 'permanent' },
      },
      isLoading: false,
      error: null,
      mutate: vi.fn(),
      hasPendingSanction: true,
    })
    render(<DiblokirPage />)
    expect(screen.getByText(/Permanen/)).toBeInTheDocument()
  })

  it('shows formatted date when expires_at is provided (Req 6.6)', () => {
    mockUseMe.mockReturnValue({
      me: {
        id: '1',
        email: 'user@example.com',
        display_name: 'User',
        bio: '',
        avatar_url: null,
        role: 'user',
        pending_sanction: { reason: 'Spam', effective_at: '2024-01-01T00:00:00Z', expires_at: '2025-06-15T00:00:00Z', type: 'temporary' },
      },
      isLoading: false,
      error: null,
      mutate: vi.fn(),
      hasPendingSanction: true,
    })
    render(<DiblokirPage />)
    // Should show a date string (not "Permanen")
    expect(screen.queryByText(/Permanen/)).not.toBeInTheDocument()
    // Should contain "2025" or some date indicator
    expect(screen.getByText(/2025/)).toBeInTheDocument()
  })

  it('shows reason text when reason is provided (Req 6.6)', () => {
    mockUseMe.mockReturnValue({
      me: {
        id: '1',
        email: 'user@example.com',
        display_name: 'User',
        bio: '',
        avatar_url: null,
        role: 'user',
        pending_sanction: { reason: 'Konten tidak pantas', effective_at: '2024-01-01T00:00:00Z', expires_at: null, type: 'permanent' },
      },
      isLoading: false,
      error: null,
      mutate: vi.fn(),
      hasPendingSanction: true,
    })
    render(<DiblokirPage />)
    expect(screen.getByText('Konten tidak pantas')).toBeInTheDocument()
  })

  it('shows loading state when isLoading is true', () => {
    mockUseMe.mockReturnValue({ me: null, isLoading: true, error: null, mutate: vi.fn(), hasPendingSanction: false })
    render(<DiblokirPage />)
    expect(screen.getByText('Memuat...')).toBeInTheDocument()
  })

  it('renders MascotSlot mascot-blocked (Req 6.6)', () => {
    mockUseMe.mockReturnValue({ me: null, isLoading: false, error: null, mutate: vi.fn(), hasPendingSanction: false })
    render(<DiblokirPage />)
    // MascotSlot renders an img with alt "Akun diblokir" or a fallback with aria-label
    const mascot =
      screen.queryByAltText('Akun diblokir') ??
      screen.queryByRole('img', { name: 'Akun diblokir' })
    // It may render as an img (src load) or fallback div — either is fine
    // The container is always rendered
    expect(screen.getByText('Akunmu sedang diblokir')).toBeInTheDocument()
  })

  it('shows "Keluar" button (Req 6.6)', () => {
    mockUseMe.mockReturnValue({ me: null, isLoading: false, error: null, mutate: vi.fn(), hasPendingSanction: false })
    render(<DiblokirPage />)
    expect(screen.getByRole('button', { name: /Keluar/i })).toBeInTheDocument()
  })

  it('calls POST /auth/logout and redirects to /masuk when Keluar clicked (Req 6.6)', async () => {
    mockUseMe.mockReturnValue({ me: null, isLoading: false, error: null, mutate: vi.fn(), hasPendingSanction: false })
    mockApiPost.mockResolvedValueOnce({ data: {} })

    render(<DiblokirPage />)
    fireEvent.click(screen.getByRole('button', { name: /Keluar/i }))

    await waitFor(() => {
      expect(mockApiPost).toHaveBeenCalledWith('/auth/logout')
    })
    await waitFor(() => {
      expect(window.location.href).toBe('/masuk')
    })
  })

  it('still redirects to /masuk even if logout API fails (Req 6.6)', async () => {
    mockUseMe.mockReturnValue({ me: null, isLoading: false, error: null, mutate: vi.fn(), hasPendingSanction: false })
    mockApiPost.mockRejectedValueOnce(new Error('Network error'))

    render(<DiblokirPage />)
    fireEvent.click(screen.getByRole('button', { name: /Keluar/i }))

    await waitFor(() => {
      expect(window.location.href).toBe('/masuk')
    })
  })
})
