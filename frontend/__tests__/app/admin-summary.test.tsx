/**
 * Tests for app/admin/page.tsx — Halaman Ringkasan Admin
 * Requirements: 16.2
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import type { AdminSummary } from '@/types/api'

// ─── Mocks ───────────────────────────────────────────────────────────────────

vi.mock('@/hooks/useAdminSummary', () => ({
  useAdminSummary: vi.fn(),
}))

import { useAdminSummary } from '@/hooks/useAdminSummary'
import AdminSummaryPage from '@/app/admin/page'

const mockUseAdminSummary = vi.mocked(useAdminSummary)
const mockMutate = vi.fn()

const mockSummary: AdminSummary = {
  pending_reports: 5,
  processing_reports: 2,
  blocked_users: 1,
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('AdminSummaryPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders heading "Ringkasan"', () => {
    mockUseAdminSummary.mockReturnValue({
      summary: mockSummary,
      isLoading: false,
      error: null,
      mutate: mockMutate,
    })

    render(<AdminSummaryPage />)

    expect(screen.getByRole('heading', { name: 'Ringkasan' })).toBeInTheDocument()
  })

  it('displays 3 stat counts from the API', () => {
    mockUseAdminSummary.mockReturnValue({
      summary: mockSummary,
      isLoading: false,
      error: null,
      mutate: mockMutate,
    })

    render(<AdminSummaryPage />)

    expect(screen.getByTestId('stat-pending-reports')).toHaveTextContent('5')
    expect(screen.getByTestId('stat-processing-reports')).toHaveTextContent('2')
    expect(screen.getByTestId('stat-blocked-users')).toHaveTextContent('1')
  })

  it('displays zero values correctly', () => {
    mockUseAdminSummary.mockReturnValue({
      summary: { pending_reports: 0, processing_reports: 0, blocked_users: 0 },
      isLoading: false,
      error: null,
      mutate: mockMutate,
    })

    render(<AdminSummaryPage />)

    expect(screen.getByTestId('stat-pending-reports')).toHaveTextContent('0')
    expect(screen.getByTestId('stat-processing-reports')).toHaveTextContent('0')
    expect(screen.getByTestId('stat-blocked-users')).toHaveTextContent('0')
  })

  it('renders stat labels', () => {
    mockUseAdminSummary.mockReturnValue({
      summary: mockSummary,
      isLoading: false,
      error: null,
      mutate: mockMutate,
    })

    render(<AdminSummaryPage />)

    expect(screen.getByText('Laporan menunggu')).toBeInTheDocument()
    expect(screen.getByText('Laporan diproses')).toBeInTheDocument()
    expect(screen.getByText('Pengguna terblokir')).toBeInTheDocument()
  })

  it('shows skeleton placeholders while loading', () => {
    mockUseAdminSummary.mockReturnValue({
      summary: null,
      isLoading: true,
      error: null,
      mutate: mockMutate,
    })

    render(<AdminSummaryPage />)

    // Stat values should not be in DOM while loading
    expect(screen.queryByTestId('stat-pending-reports')).not.toBeInTheDocument()
    expect(screen.queryByTestId('stat-processing-reports')).not.toBeInTheDocument()
    expect(screen.queryByTestId('stat-blocked-users')).not.toBeInTheDocument()

    // Labels should still appear
    expect(screen.getByText('Laporan menunggu')).toBeInTheDocument()
    expect(screen.getByText('Laporan diproses')).toBeInTheDocument()
    expect(screen.getByText('Pengguna terblokir')).toBeInTheDocument()
  })

  it('shows error state with retry button on fetch failure', () => {
    mockUseAdminSummary.mockReturnValue({
      summary: null,
      isLoading: false,
      error: new Error('Network error'),
      mutate: mockMutate,
    })

    render(<AdminSummaryPage />)

    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(
      screen.getByText('Gagal memuat ringkasan. Periksa koneksimu dan coba lagi.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Coba lagi' })).toBeInTheDocument()
  })

  it('calls mutate when "Coba lagi" is clicked', () => {
    mockUseAdminSummary.mockReturnValue({
      summary: null,
      isLoading: false,
      error: new Error('Network error'),
      mutate: mockMutate,
    })

    render(<AdminSummaryPage />)

    fireEvent.click(screen.getByRole('button', { name: 'Coba lagi' }))

    expect(mockMutate).toHaveBeenCalledOnce()
  })

  it('does not render decorative charts or graphics', () => {
    mockUseAdminSummary.mockReturnValue({
      summary: mockSummary,
      isLoading: false,
      error: null,
      mutate: mockMutate,
    })

    const { container } = render(<AdminSummaryPage />)

    // No SVG charts, no canvas elements
    expect(container.querySelectorAll('svg')).toHaveLength(0)
    expect(container.querySelectorAll('canvas')).toHaveLength(0)
  })

  it('shows dash when summary value is null (graceful fallback)', () => {
    // summary loaded but a value could theoretically be null at runtime
    mockUseAdminSummary.mockReturnValue({
      summary: null,
      isLoading: false,
      error: null,
      mutate: mockMutate,
    })

    render(<AdminSummaryPage />)

    // No stat values when summary is null but no error either — shows '—'
    const dashes = screen.getAllByText('—')
    expect(dashes).toHaveLength(3)
  })
})
