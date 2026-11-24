/**
 * Tests for /daftar page (Requirements 5.6–5.9)
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'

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

import DaftarPage from '@/app/(auth)/daftar/page'
import { api, AppError } from '@/lib/api'

const mockApiPost = vi.mocked(api.post)

function fillForm({
  name = 'Pengguna Baru',
  email = 'user@example.com',
  password = 'password123',
}: { name?: string; email?: string; password?: string } = {}) {
  fireEvent.change(screen.getByLabelText('Nama tampilan'), { target: { value: name } })
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: email } })
  fireEvent.change(screen.getByLabelText('Kata sandi'), { target: { value: password } })
}

function submitForm() {
  fireEvent.submit(screen.getByLabelText('Nama tampilan').closest('form')!)
}

// ---------------------------------------------------------------------------
// Tests that do NOT need fake timers
// ---------------------------------------------------------------------------

describe('Halaman Daftar (/daftar)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // --- Render -----------------------------------------------------------

  it('renders without throwing', () => {
    expect(() => render(<DaftarPage />)).not.toThrow()
  })

  it('shows page heading (Req 5.6)', () => {
    render(<DaftarPage />)
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument()
  })

  it('shows nama tampilan, email, kata sandi fields (Req 5.6)', () => {
    render(<DaftarPage />)
    expect(screen.getByLabelText('Nama tampilan')).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toBeInTheDocument()
    expect(screen.getByLabelText('Kata sandi')).toBeInTheDocument()
  })

  it('shows password strength indicator with 4 segments (Req 5.6)', () => {
    render(<DaftarPage />)
    expect(screen.getAllByTestId('strength-segment')).toHaveLength(4)
  })

  it('shows link to /masuk', () => {
    render(<DaftarPage />)
    expect(screen.getByRole('link', { name: /masuk/i })).toHaveAttribute('href', '/masuk')
  })

  // --- Submit button disabled state ------------------------------------

  it('submit button disabled when all fields empty', () => {
    render(<DaftarPage />)
    expect(screen.getByRole('button', { name: /daftar/i })).toBeDisabled()
  })

  it('submit button disabled when only name filled', () => {
    render(<DaftarPage />)
    fireEvent.change(screen.getByLabelText('Nama tampilan'), { target: { value: 'Budi' } })
    expect(screen.getByRole('button', { name: /daftar/i })).toBeDisabled()
  })

  it('submit button enabled when all fields filled', () => {
    render(<DaftarPage />)
    fillForm()
    expect(screen.getByRole('button', { name: /daftar/i })).not.toBeDisabled()
  })

  // --- Client-side validation ------------------------------------------

  it('shows error when nama tampilan < 2 chars (Req 5.9)', async () => {
    render(<DaftarPage />)
    fillForm({ name: 'A' })
    submitForm()
    await waitFor(() => {
      expect(screen.getByText(/nama tampilan minimal 2 karakter/i)).toBeInTheDocument()
    })
  })

  it('shows error when nama tampilan > 50 chars (Req 5.9)', async () => {
    render(<DaftarPage />)
    fillForm({ name: 'A'.repeat(51) })
    submitForm()
    await waitFor(() => {
      expect(screen.getByText(/nama tampilan maksimal 50 karakter/i)).toBeInTheDocument()
    })
  })

  it('shows error for invalid email (Req 5.9)', async () => {
    render(<DaftarPage />)
    fillForm({ email: 'bukan-email' })
    submitForm()
    await waitFor(() => {
      expect(screen.getByText(/format email tidak valid/i)).toBeInTheDocument()
    })
  })

  it('shows error when password < 8 chars (Req 5.9)', async () => {
    render(<DaftarPage />)
    fillForm({ password: '1234567' })
    submitForm()
    await waitFor(() => {
      expect(screen.getByText(/kata sandi minimal 8 karakter/i)).toBeInTheDocument()
    })
  })

  it('does NOT call api when validation fails', async () => {
    render(<DaftarPage />)
    fillForm({ password: 'short' })
    submitForm()
    await waitFor(() => {
      expect(mockApiPost).not.toHaveBeenCalled()
    })
  })

  // --- Password strength indicator -------------------------------------

  it('all segments inactive when password empty', () => {
    render(<DaftarPage />)
    screen.getAllByTestId('strength-segment').forEach(seg => {
      expect(seg).toHaveAttribute('data-active', 'false')
    })
  })

  it('1 segment active for short password (1-3 chars)', () => {
    render(<DaftarPage />)
    fireEvent.change(screen.getByLabelText('Kata sandi'), { target: { value: 'ab' } })
    const segments = screen.getAllByTestId('strength-segment')
    expect(segments[0]).toHaveAttribute('data-active', 'true')
    expect(segments[1]).toHaveAttribute('data-active', 'false')
  })

  it('4 segments active for strong password (≥12 chars, mixed)', () => {
    render(<DaftarPage />)
    fireEvent.change(screen.getByLabelText('Kata sandi'), { target: { value: 'StrongPass123!' } })
    screen.getAllByTestId('strength-segment').forEach(seg => {
      expect(seg).toHaveAttribute('data-active', 'true')
    })
  })

  // --- Successful registration -----------------------------------------

  it('calls POST /auth/register with correct payload (Req 5.7)', async () => {
    mockApiPost.mockResolvedValueOnce({ data: {} })
    render(<DaftarPage />)
    fillForm()
    submitForm()
    await waitFor(() => {
      expect(mockApiPost).toHaveBeenCalledWith('/auth/register', {
        display_name: 'Pengguna Baru',
        email: 'user@example.com',
        password: 'password123',
      })
    })
  })

  it('shows "Cek emailmu" screen on success (Req 5.8)', async () => {
    mockApiPost.mockResolvedValueOnce({ data: {} })
    render(<DaftarPage />)
    fillForm()
    submitForm()
    await waitFor(() => {
      expect(screen.getByText(/cek emailmu/i)).toBeInTheDocument()
    })
  })

  it('shows resend button on success screen (Req 5.8)', async () => {
    mockApiPost.mockResolvedValueOnce({ data: {} })
    render(<DaftarPage />)
    fillForm()
    submitForm()
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /kirim ulang/i })).toBeInTheDocument()
    })
  })

  it('resend button disabled immediately after success (Req 5.8)', async () => {
    mockApiPost.mockResolvedValueOnce({ data: {} })
    render(<DaftarPage />)
    fillForm()
    submitForm()
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /kirim ulang/i })).toBeDisabled()
    })
  })

  it('resend button shows "60 detik" in label (Req 5.8)', async () => {
    mockApiPost.mockResolvedValueOnce({ data: {} })
    render(<DaftarPage />)
    fillForm()
    submitForm()
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /kirim ulang.*60 detik/i })).toBeInTheDocument()
    })
  })

  // --- API error handling ----------------------------------------------

  it('shows error message when registration fails (Req 5.9)', async () => {
    mockApiPost.mockRejectedValueOnce(
      new AppError('REGISTRATION_FAILED', 'Registration failed', 400),
    )
    render(<DaftarPage />)
    fillForm()
    submitForm()
    await waitFor(() => {
      expect(screen.getByText('Registration failed')).toBeInTheDocument()
    })
  })

  it('shows field error when EMAIL_ALREADY_TAKEN (Req 5.9)', async () => {
    mockApiPost.mockRejectedValueOnce(
      new AppError('EMAIL_ALREADY_TAKEN', 'Email already taken', 409),
    )
    render(<DaftarPage />)
    fillForm()
    submitForm()
    await waitFor(() => {
      expect(screen.getByText(/email sudah digunakan/i)).toBeInTheDocument()
    })
  })

  it('EMAIL_ALREADY_TAKEN does NOT navigate to success screen', async () => {
    mockApiPost.mockRejectedValueOnce(
      new AppError('EMAIL_ALREADY_TAKEN', 'Email already taken', 409),
    )
    render(<DaftarPage />)
    fillForm()
    submitForm()
    await waitFor(() => screen.getByText(/email sudah digunakan/i))
    expect(screen.queryByText(/cek emailmu/i)).not.toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// Tests that need fake timers (countdown behavior)
// ---------------------------------------------------------------------------

describe('Halaman Daftar — countdown (Req 5.8)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers({ shouldAdvanceTime: true })
  })

  afterEach(() => {
    vi.runOnlyPendingTimers()
    vi.useRealTimers()
  })

  it('countdown decreases over time', async () => {
    mockApiPost.mockResolvedValueOnce({ data: {} })
    render(<DaftarPage />)
    fillForm()
    submitForm()

    await waitFor(() =>
      screen.getByRole('button', { name: /kirim ulang.*60 detik/i })
    )

    act(() => { vi.advanceTimersByTime(10000) })

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /kirim ulang.*50 detik/i })).toBeInTheDocument()
    })
  })

  it('resend button becomes enabled after 60 seconds', async () => {
    mockApiPost.mockResolvedValueOnce({ data: {} })
    render(<DaftarPage />)
    fillForm()
    submitForm()

    await waitFor(() =>
      screen.getByRole('button', { name: /kirim ulang/i })
    )

    act(() => { vi.advanceTimersByTime(61000) })

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /^kirim ulang$/i })).not.toBeDisabled()
    })
  })

  it('clicking resend calls POST /auth/resend-verification', async () => {
    mockApiPost
      .mockResolvedValueOnce({ data: {} })
      .mockResolvedValueOnce({ data: {} })

    render(<DaftarPage />)
    fillForm({ email: 'user@example.com' })
    submitForm()

    await waitFor(() => screen.getByRole('button', { name: /kirim ulang/i }))
    act(() => { vi.advanceTimersByTime(61000) })
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /^kirim ulang$/i })).not.toBeDisabled()
    )

    fireEvent.click(screen.getByRole('button', { name: /^kirim ulang$/i }))

    await waitFor(() => {
      expect(mockApiPost).toHaveBeenCalledWith('/auth/resend-verification', {
        email: 'user@example.com',
      })
    })
  })

  it('resend resets countdown to 60 after clicking', async () => {
    mockApiPost
      .mockResolvedValueOnce({ data: {} })
      .mockResolvedValueOnce({ data: {} })

    render(<DaftarPage />)
    fillForm()
    submitForm()

    await waitFor(() => screen.getByRole('button', { name: /kirim ulang/i }))
    act(() => { vi.advanceTimersByTime(61000) })
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /^kirim ulang$/i })).not.toBeDisabled()
    )

    fireEvent.click(screen.getByRole('button', { name: /^kirim ulang$/i }))

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /kirim ulang.*60 detik/i })).toBeInTheDocument()
    })
  })
})
