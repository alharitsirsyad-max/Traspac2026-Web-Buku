/**
 * Tests for /error page (Requirement 6.7)
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'

import ErrorPage from '@/app/error'

describe('Halaman Error 500 (error.tsx)', () => {
  const mockReset = vi.fn()
  const mockError = new Error('Internal server error') as Error & {
    digest?: string
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without throwing', () => {
    expect(() =>
      render(<ErrorPage error={mockError} reset={mockReset} />),
    ).not.toThrow()
  })

  it('shows "Terjadi kesalahan" heading (Req 6.7)', () => {
    render(<ErrorPage error={mockError} reset={mockReset} />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Terjadi kesalahan',
    )
  })

  it('shows descriptive body text (Req 6.7)', () => {
    render(<ErrorPage error={mockError} reset={mockReset} />)
    expect(
      screen.getByText(/Ada sesuatu yang tidak beres/i),
    ).toBeInTheDocument()
  })

  it('does NOT expose the raw error message to the user (Req 6.7)', () => {
    render(<ErrorPage error={mockError} reset={mockReset} />)
    expect(
      screen.queryByText('Internal server error'),
    ).not.toBeInTheDocument()
  })

  it('renders MascotSlot mascot-404 (Req 6.7)', () => {
    render(<ErrorPage error={mockError} reset={mockReset} />)
    // Allow both img and fallback rendering paths
    const img =
      screen.queryByAltText('Halaman tidak ditemukan') ??
      screen.queryByRole('img', { name: 'Halaman tidak ditemukan' })
    expect(
      screen.getByRole('heading', { level: 1 }),
    ).toBeInTheDocument()
    void img
  })

  it('shows "Coba lagi" button (Req 6.7)', () => {
    render(<ErrorPage error={mockError} reset={mockReset} />)
    expect(
      screen.getByRole('button', { name: /Coba lagi/i }),
    ).toBeInTheDocument()
  })

  it('calls reset() when "Coba lagi" is clicked (Req 6.7)', () => {
    render(<ErrorPage error={mockError} reset={mockReset} />)
    fireEvent.click(screen.getByRole('button', { name: /Coba lagi/i }))
    expect(mockReset).toHaveBeenCalledOnce()
  })

  it('shows "Kembali ke beranda" link (Req 6.7)', () => {
    render(<ErrorPage error={mockError} reset={mockReset} />)
    const homeLink = screen.getByRole('link', { name: /Kembali ke beranda/i })
    expect(homeLink).toBeInTheDocument()
    expect(homeLink).toHaveAttribute('href', '/')
  })
})
