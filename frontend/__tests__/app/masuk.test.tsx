/**
 * Tests for /masuk page (Requirements 5.1–5.6)
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'

// Mock next/link
vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode; [key: string]: unknown }) => (
    <a href={href} {...props}>{children}</a>
  ),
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

// Mock lib/auth
vi.mock('@/lib/auth', () => ({
  redirectAfterLogin: vi.fn(),
  getNextParam: vi.fn(() => null),
}))

import MasukPage from '@/app/(auth)/masuk/page'
import { api, AppError } from '@/lib/api'
import { redirectAfterLogin } from '@/lib/auth'

const mockApiPost = vi.mocked(api.post)
const mockRedirectAfterLogin = vi.mocked(redirectAfterLogin)

// Helper: fill and submit the login form
function fillAndSubmit(email: string, password: string) {
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: email } })
  fireEvent.change(screen.getByLabelText('Kata sandi'), { target: { value: password } })
  fireEvent.submit(screen.getByLabelText('Email').closest('form')!)
}

describe('Halaman Masuk (/masuk)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without throwing', () => {
    expect(() => render(<MasukPage />)).not.toThrow()
  })

  it('shows page heading (Req 5.1)', () => {
    render(<MasukPage />)
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument()
  })

  it('shows Google login button (Req 5.1)', () => {
    render(<MasukPage />)
    expect(screen.getByText(/Lanjut dengan Google/i)).toBeInTheDocument()
  })

  it('shows email and password input fields (Req 5.1)', () => {
    render(<MasukPage />)
    expect(screen.getByLabelText('Email')).toBeInTheDocument()
    expect(screen.getByLabelText('Kata sandi')).toBeInTheDocument()
  })

  it('shows submit button "Masuk"', () => {
    render(<MasukPage />)
    expect(screen.getByRole('button', { name: /^Masuk/i })).toBeInTheDocument()
  })

  it('shows link to /daftar (Req 5.2)', () => {
    render(<MasukPage />)
    const link = screen.getByRole('link', { name: /Daftar/i })
    expect(link).toBeInTheDocument()
    expect(link).toHaveAttribute('href', '/daftar')
  })

  it('submit button is disabled when fields are empty', () => {
    render(<MasukPage />)
    expect(screen.getByRole('button', { name: /^Masuk/i })).toBeDisabled()
  })

  it('calls api.post on form submit with email and password (Req 5.4)', async () => {
    mockApiPost.mockResolvedValueOnce({ data: {} })
    render(<MasukPage />)
    fillAndSubmit('user@example.com', 'password123')

    await waitFor(() => {
      expect(mockApiPost).toHaveBeenCalledWith('/auth/login', {
        email: 'user@example.com',
        password: 'password123',
      })
    })
  })

  it('calls redirectAfterLogin on successful login (Req 5.4)', async () => {
    mockApiPost.mockResolvedValueOnce({ data: {} })
    render(<MasukPage />)
    fillAndSubmit('user@example.com', 'pass1234')

    await waitFor(() => {
      expect(mockRedirectAfterLogin).toHaveBeenCalledOnce()
    })
  })

  it('shows generic error when login fails (Req 5.5)', async () => {
    mockApiPost.mockRejectedValueOnce(
      new AppError('INVALID_CREDENTIALS', 'Invalid credentials', 401),
    )
    render(<MasukPage />)
    fillAndSubmit('user@example.com', 'wrongpass')

    await waitFor(() => {
      expect(screen.getByText('Email atau kata sandi tidak cocok.')).toBeInTheDocument()
    })
  })

  it('shows generic error for any non-EMAIL_NOT_VERIFIED error (Req 5.5)', async () => {
    mockApiPost.mockRejectedValueOnce(
      new AppError('SERVER_ERROR', 'Internal error', 500),
    )
    render(<MasukPage />)
    fillAndSubmit('user@example.com', 'pass')

    await waitFor(() => {
      expect(screen.getByText('Email atau kata sandi tidak cocok.')).toBeInTheDocument()
    })
  })

  it('shows verification banner when EMAIL_NOT_VERIFIED (Req 5.6)', async () => {
    mockApiPost.mockRejectedValueOnce(
      new AppError('EMAIL_NOT_VERIFIED', 'Email not verified', 403),
    )
    render(<MasukPage />)
    fillAndSubmit('user@example.com', 'pass123')

    await waitFor(() => {
      expect(screen.getByText('Emailmu belum diverifikasi.')).toBeInTheDocument()
    })
  })

  it('shows resend button when EMAIL_NOT_VERIFIED (Req 5.6)', async () => {
    mockApiPost.mockRejectedValueOnce(
      new AppError('EMAIL_NOT_VERIFIED', 'Email not verified', 403),
    )
    render(<MasukPage />)
    fillAndSubmit('user@example.com', 'pass123')

    await waitFor(() => {
      expect(screen.getByText(/Kirim ulang email verifikasi/i)).toBeInTheDocument()
    })
  })

  it('calls resend-verification API when resend button clicked', async () => {
    mockApiPost
      .mockRejectedValueOnce(new AppError('EMAIL_NOT_VERIFIED', 'not verified', 403))
      .mockResolvedValueOnce({ data: {} })

    render(<MasukPage />)
    fillAndSubmit('user@example.com', 'pass123')

    await waitFor(() => screen.getByText(/Kirim ulang email verifikasi/i))
    fireEvent.click(screen.getByText(/Kirim ulang email verifikasi/i))

    await waitFor(() => {
      expect(mockApiPost).toHaveBeenCalledWith('/auth/resend-verification', {
        email: 'user@example.com',
      })
    })
  })

  it('shows success banner after resend', async () => {
    mockApiPost
      .mockRejectedValueOnce(new AppError('EMAIL_NOT_VERIFIED', 'not verified', 403))
      .mockResolvedValueOnce({ data: {} })

    render(<MasukPage />)
    fillAndSubmit('user@example.com', 'pass123')

    await waitFor(() => screen.getByText(/Kirim ulang email verifikasi/i))
    fireEvent.click(screen.getByText(/Kirim ulang email verifikasi/i))

    await waitFor(() => {
      expect(screen.getByText(/Email verifikasi sudah dikirim/i)).toBeInTheDocument()
    })
  })

  it('does not show generic error when EMAIL_NOT_VERIFIED', async () => {
    mockApiPost.mockRejectedValueOnce(
      new AppError('EMAIL_NOT_VERIFIED', 'not verified', 403),
    )
    render(<MasukPage />)
    fillAndSubmit('user@example.com', 'pass123')

    await waitFor(() => screen.getByText('Emailmu belum diverifikasi.'))
    expect(screen.queryByText('Email atau kata sandi tidak cocok.')).not.toBeInTheDocument()
  })
})
