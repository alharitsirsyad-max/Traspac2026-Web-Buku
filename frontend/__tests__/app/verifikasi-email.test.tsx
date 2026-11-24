/**
 * Tests for /verifikasi-email page (Requirements 5.10–5.11)
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

// Mock next/link
vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string
    children: React.ReactNode
    [key: string]: unknown
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}))

// Mock next/navigation
const mockGet = vi.fn()
vi.mock('next/navigation', () => ({
  useSearchParams: () => ({ get: mockGet }),
}))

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

import VerifikasiEmailPage from '@/app/(auth)/verifikasi-email/page'
import { api, AppError } from '@/lib/api'

const mockApiPost = vi.mocked(api.post)

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Set up search params: token and optional email. */
function setSearchParams({
  token,
  email,
}: {
  token?: string | null
  email?: string | null
} = {}) {
  mockGet.mockImplementation((key: string) => {
    if (key === 'token') return token ?? null
    if (key === 'email') return email ?? null
    return null
  })
}

// ---------------------------------------------------------------------------
// Suite: missing token
// ---------------------------------------------------------------------------

describe('Halaman Verifikasi Email — no token (Req 5.10)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setSearchParams({ token: null })
  })

  it('renders without throwing', () => {
    expect(() => render(<VerifikasiEmailPage />)).not.toThrow()
  })

  it('shows "Verifikasi gagal" heading when token absent', async () => {
    render(<VerifikasiEmailPage />)
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /verifikasi gagal/i })
      ).toBeInTheDocument()
    })
  })

  it('shows informative message about missing token', async () => {
    render(<VerifikasiEmailPage />)
    await waitFor(() => {
      expect(
        screen.getByText(/token verifikasi tidak ditemukan/i)
      ).toBeInTheDocument()
    })
  })

  it('does NOT call POST /auth/verify-email when token is absent', () => {
    render(<VerifikasiEmailPage />)
    expect(mockApiPost).not.toHaveBeenCalledWith(
      '/auth/verify-email',
      expect.anything()
    )
  })

  it('shows link to /masuk even when token missing', async () => {
    render(<VerifikasiEmailPage />)
    await waitFor(() => {
      const masukLink = screen.getByRole('link', { name: /masuk/i })
      expect(masukLink).toHaveAttribute('href', '/masuk')
    })
  })
})

// ---------------------------------------------------------------------------
// Suite: successful verification
// ---------------------------------------------------------------------------

describe('Halaman Verifikasi Email — success (Req 5.10–5.11)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setSearchParams({ token: 'valid-token-abc123' })
  })

  it('calls POST /auth/verify-email with the token from URL (Req 5.10)', async () => {
    mockApiPost.mockResolvedValueOnce({ data: {} })
    render(<VerifikasiEmailPage />)
    await waitFor(() => {
      expect(mockApiPost).toHaveBeenCalledWith('/auth/verify-email', {
        token: 'valid-token-abc123',
      })
    })
  })

  it('shows "Email berhasil diverifikasi" heading on success (Req 5.10)', async () => {
    mockApiPost.mockResolvedValueOnce({ data: {} })
    render(<VerifikasiEmailPage />)
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /email berhasil diverifikasi/i })
      ).toBeInTheDocument()
    })
  })

  it('shows subtext about account being active (Req 5.10)', async () => {
    mockApiPost.mockResolvedValueOnce({ data: {} })
    render(<VerifikasiEmailPage />)
    await waitFor(() => {
      expect(screen.getByText(/akunmu sudah aktif/i)).toBeInTheDocument()
    })
  })

  it('shows "Masuk sekarang" button on success (Req 5.11)', async () => {
    mockApiPost.mockResolvedValueOnce({ data: {} })
    render(<VerifikasiEmailPage />)
    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: /masuk sekarang/i })
      ).toBeInTheDocument()
    })
  })

  it('"Masuk sekarang" button links to /masuk (Req 5.11)', async () => {
    mockApiPost.mockResolvedValueOnce({ data: {} })
    render(<VerifikasiEmailPage />)
    await waitFor(() => {
      // The button is wrapped in a Link — find the anchor
      const link = screen.getByRole('link', { name: /masuk sekarang/i })
      expect(link).toHaveAttribute('href', '/masuk')
    })
  })

  it('does NOT show "Verifikasi gagal" on success', async () => {
    mockApiPost.mockResolvedValueOnce({ data: {} })
    render(<VerifikasiEmailPage />)
    await waitFor(() =>
      screen.getByRole('heading', { name: /email berhasil diverifikasi/i })
    )
    expect(
      screen.queryByRole('heading', { name: /verifikasi gagal/i })
    ).not.toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// Suite: failed / expired verification
// ---------------------------------------------------------------------------

describe('Halaman Verifikasi Email — error (Req 5.10)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setSearchParams({ token: 'expired-token', email: 'user@example.com' })
  })

  it('shows "Verifikasi gagal" heading when API returns TOKEN_EXPIRED', async () => {
    mockApiPost.mockRejectedValueOnce(
      new AppError('TOKEN_EXPIRED', 'Token sudah kedaluwarsa.', 400)
    )
    render(<VerifikasiEmailPage />)
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /verifikasi gagal/i })
      ).toBeInTheDocument()
    })
  })

  it('shows API error message on failure', async () => {
    mockApiPost.mockRejectedValueOnce(
      new AppError('TOKEN_EXPIRED', 'Token sudah kedaluwarsa.', 400)
    )
    render(<VerifikasiEmailPage />)
    await waitFor(() => {
      expect(screen.getByText(/token sudah kedaluwarsa/i)).toBeInTheDocument()
    })
  })

  it('shows "Kirim ulang verifikasi" button when token expired (Req 5.10)', async () => {
    mockApiPost.mockRejectedValueOnce(
      new AppError('TOKEN_EXPIRED', 'Token sudah kedaluwarsa.', 400)
    )
    render(<VerifikasiEmailPage />)
    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: /kirim ulang verifikasi/i })
      ).toBeInTheDocument()
    })
  })

  it('shows "Kirim ulang verifikasi" button when token invalid', async () => {
    mockApiPost.mockRejectedValueOnce(
      new AppError('TOKEN_INVALID', 'Token tidak valid.', 400)
    )
    render(<VerifikasiEmailPage />)
    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: /kirim ulang verifikasi/i })
      ).toBeInTheDocument()
    })
  })

  it('shows fallback error message when non-AppError thrown', async () => {
    mockApiPost.mockRejectedValueOnce(new Error('network error'))
    render(<VerifikasiEmailPage />)
    await waitFor(() => {
      expect(
        screen.getByText(/token verifikasi tidak valid atau sudah kedaluwarsa/i)
      ).toBeInTheDocument()
    })
  })

  it('shows link to /masuk on error page', async () => {
    mockApiPost.mockRejectedValueOnce(
      new AppError('TOKEN_EXPIRED', 'Token sudah kedaluwarsa.', 400)
    )
    render(<VerifikasiEmailPage />)
    await waitFor(() => {
      expect(screen.getByRole('link', { name: /masuk/i })).toHaveAttribute(
        'href',
        '/masuk'
      )
    })
  })

  it('clicking "Kirim ulang" calls POST /auth/resend-verification', async () => {
    mockApiPost
      .mockRejectedValueOnce(
        new AppError('TOKEN_EXPIRED', 'Token sudah kedaluwarsa.', 400)
      )
      .mockResolvedValueOnce({ data: {} })

    render(<VerifikasiEmailPage />)
    await waitFor(() =>
      screen.getByRole('button', { name: /kirim ulang verifikasi/i })
    )

    fireEvent.click(screen.getByRole('button', { name: /kirim ulang verifikasi/i }))

    await waitFor(() => {
      expect(mockApiPost).toHaveBeenCalledWith('/auth/resend-verification', {
        email: 'user@example.com',
      })
    })
  })

  it('shows confirmation message after successful resend', async () => {
    mockApiPost
      .mockRejectedValueOnce(
        new AppError('TOKEN_EXPIRED', 'Token sudah kedaluwarsa.', 400)
      )
      .mockResolvedValueOnce({ data: {} })

    render(<VerifikasiEmailPage />)
    await waitFor(() =>
      screen.getByRole('button', { name: /kirim ulang verifikasi/i })
    )

    fireEvent.click(screen.getByRole('button', { name: /kirim ulang verifikasi/i }))

    await waitFor(() => {
      expect(
        screen.getByText(/email verifikasi sudah dikirim/i)
      ).toBeInTheDocument()
    })
  })
})

// ---------------------------------------------------------------------------
// Suite: countdown behavior after resend
// ---------------------------------------------------------------------------

describe('Halaman Verifikasi Email — countdown setelah kirim ulang (Req 4.9)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setSearchParams({ token: 'expired-token', email: 'user@example.com' })
    vi.useFakeTimers({ shouldAdvanceTime: true })
  })

  afterEach(() => {
    vi.runOnlyPendingTimers()
    vi.useRealTimers()
  })

  it('resend button shows countdown after clicking', async () => {
    mockApiPost
      .mockRejectedValueOnce(
        new AppError('TOKEN_EXPIRED', 'Token sudah kedaluwarsa.', 400)
      )
      .mockResolvedValueOnce({ data: {} })

    render(<VerifikasiEmailPage />)
    await waitFor(() =>
      screen.getByRole('button', { name: /kirim ulang verifikasi/i })
    )

    fireEvent.click(screen.getByRole('button', { name: /kirim ulang verifikasi/i }))

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: /kirim ulang.*60 detik/i })
      ).toBeInTheDocument()
    })
  })

  it('resend button is disabled during countdown', async () => {
    mockApiPost
      .mockRejectedValueOnce(
        new AppError('TOKEN_EXPIRED', 'Token sudah kedaluwarsa.', 400)
      )
      .mockResolvedValueOnce({ data: {} })

    render(<VerifikasiEmailPage />)
    await waitFor(() =>
      screen.getByRole('button', { name: /kirim ulang verifikasi/i })
    )

    fireEvent.click(screen.getByRole('button', { name: /kirim ulang verifikasi/i }))

    await waitFor(() =>
      screen.getByRole('button', { name: /kirim ulang.*60 detik/i })
    )

    expect(
      screen.getByRole('button', { name: /kirim ulang.*60 detik/i })
    ).toBeDisabled()
  })

  it('countdown decreases over time', async () => {
    mockApiPost
      .mockRejectedValueOnce(
        new AppError('TOKEN_EXPIRED', 'Token sudah kedaluwarsa.', 400)
      )
      .mockResolvedValueOnce({ data: {} })

    render(<VerifikasiEmailPage />)
    await waitFor(() =>
      screen.getByRole('button', { name: /kirim ulang verifikasi/i })
    )

    fireEvent.click(screen.getByRole('button', { name: /kirim ulang verifikasi/i }))

    await waitFor(() =>
      screen.getByRole('button', { name: /kirim ulang.*60 detik/i })
    )

    act(() => {
      vi.advanceTimersByTime(10000)
    })

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: /kirim ulang.*50 detik/i })
      ).toBeInTheDocument()
    })
  })

  it('resend button re-enables after countdown finishes', async () => {
    mockApiPost
      .mockRejectedValueOnce(
        new AppError('TOKEN_EXPIRED', 'Token sudah kedaluwarsa.', 400)
      )
      .mockResolvedValueOnce({ data: {} })

    render(<VerifikasiEmailPage />)
    await waitFor(() =>
      screen.getByRole('button', { name: /kirim ulang verifikasi/i })
    )

    fireEvent.click(screen.getByRole('button', { name: /kirim ulang verifikasi/i }))

    await waitFor(() =>
      screen.getByRole('button', { name: /kirim ulang.*60 detik/i })
    )

    act(() => {
      vi.advanceTimersByTime(61000)
    })

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: /kirim ulang verifikasi/i })
      ).not.toBeDisabled()
    })
  })
})
