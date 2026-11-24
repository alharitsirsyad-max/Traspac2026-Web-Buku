/**
 * Tests for Halaman Dashboard (/dashboard/page.tsx)
 * Requirements: 13.1–13.10
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import type { Dashboard, Me, Report } from '@/types/api'

// ─── Mocks ───────────────────────────────────────────────────────────────────

vi.mock('@/hooks/useDashboard', () => ({
  useDashboard: vi.fn(),
}))

vi.mock('@/hooks/useMe', () => ({
  useMe: vi.fn(),
}))

vi.mock('@/hooks/useMyReports', () => ({
  useMyReports: vi.fn(),
}))

// ModalUnggah is complex; mock it so dashboard tests stay focused
vi.mock('@/components/cerita/ModalUnggah', () => ({
  default: ({ open, onClose }: { open: boolean; onClose: () => void }) =>
    open ? (
      <div data-testid="modal-unggah">
        <button onClick={onClose}>Tutup modal</button>
      </div>
    ) : null,
}))

// ─── Imports after mocks ──────────────────────────────────────────────────────

import { useDashboard } from '@/hooks/useDashboard'
import { useMe } from '@/hooks/useMe'
import { useMyReports } from '@/hooks/useMyReports'
import DashboardPage from '@/app/(main)/dashboard/page'

const mockUseDashboard = vi.mocked(useDashboard)
const mockUseMe = vi.mocked(useMe)
const mockUseMyReports = vi.mocked(useMyReports)

// ─── Test data ────────────────────────────────────────────────────────────────

const mockMe: Me = {
  id: 'user-1',
  email: 'penulis@email.com',
  display_name: 'Penulis Satu',
  bio: 'Saya suka menulis.',
  avatar_url: null,
  role: 'user',
}

const mockDashboard: Dashboard = {
  stats: {
    total_readers: 150,
    weighted_avg_rating: 4.3,
    unread_message_count: 5,
  },
  stories: [
    {
      id: 'story-1',
      public_id: 'abc123',
      title: 'Cerita Pertamaku',
      is_anonymous: false,
      author_id: 'user-1',
      author: { display_name: 'Penulis Satu', avatar_url: null },
      age_rating: { id: 1, label: 'Semua Umur' },
      genres: [{ id: 1, name: 'Romansa' }],
      stats: {
        view_count: 100,
        rating_sum: 43,
        rating_count: 10,
        message_count: 7,
        avg_rating: 4.3,
      },
      status: 'active',
      created_at: '2024-01-01T00:00:00Z',
      unread_message_count: 2,
    },
  ],
}

const mockReports: Report[] = [
  {
    id: 'report-1',
    reporter_id: 'user-1',
    target_type: 'story',
    target_id: 'story-x',
    reasons: ['spam'],
    note: null,
    status: 'pending',
    created_at: '2024-03-01T00:00:00Z',
    updated_at: '2024-03-01T00:00:00Z',
  },
]

// ─── Helpers ─────────────────────────────────────────────────────────────────

function setupDefaults({
  dashboard = mockDashboard as Dashboard | null,
  isDashboardLoading = false,
  dashboardError = undefined as unknown,
  me = mockMe as Me | null,
  isMeLoading = false,
  reports = mockReports,
  isReportsLoading = false,
  reportsError = undefined as unknown,
} = {}) {
  mockUseDashboard.mockReturnValue({
    dashboard,
    isLoading: isDashboardLoading,
    error: dashboardError,
    mutate: vi.fn(),
  })

  mockUseMe.mockReturnValue({
    me,
    isLoading: isMeLoading,
    error: undefined,
    mutate: vi.fn(),
    hasPendingSanction: false,
  })

  mockUseMyReports.mockReturnValue({
    reports,
    isLoading: isReportsLoading,
    error: reportsError,
    mutate: vi.fn(),
  })
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('Dashboard (/dashboard)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // ── Profil zona (Req 13.2) ─────────────────────────────────────────────────

  it('renders user display name in profile zone (Req 13.2)', () => {
    setupDefaults()
    render(<DashboardPage />)
    expect(screen.getByText('Penulis Satu')).toBeInTheDocument()
  })

  it('renders "Ubah profil" button (Req 13.2)', () => {
    setupDefaults()
    render(<DashboardPage />)
    expect(screen.getByRole('button', { name: /Ubah profil/i })).toBeInTheDocument()
  })

  it('shows profile skeleton while user data loads (Req 13.1)', () => {
    setupDefaults({ isMeLoading: true, me: null })
    render(<DashboardPage />)
    // With me=null and loading, ProfilRingkas is not rendered
    expect(screen.queryByRole('button', { name: /Ubah profil/i })).not.toBeInTheDocument()
  })

  // ── Statistik zona (Req 13.6) ──────────────────────────────────────────────

  it('renders statistics zone with correct numbers (Req 13.6)', () => {
    setupDefaults()
    render(<DashboardPage />)
    expect(screen.getByText('150')).toBeInTheDocument()   // total_readers
    expect(screen.getByText('4.3')).toBeInTheDocument()   // weighted_avg_rating
    expect(screen.getByText('5')).toBeInTheDocument()     // unread_message_count
  })

  // ── Tab navigation (Req 13.1) ──────────────────────────────────────────────

  it('renders both tabs (Req 13.1)', () => {
    setupDefaults()
    render(<DashboardPage />)
    expect(screen.getByRole('tab', { name: 'Cerita saya' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Laporan saya' })).toBeInTheDocument()
  })

  it('"Cerita saya" tab is active by default', () => {
    setupDefaults()
    render(<DashboardPage />)
    expect(screen.getByRole('tab', { name: 'Cerita saya' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tab', { name: 'Laporan saya' })).toHaveAttribute('aria-selected', 'false')
  })

  it('clicking "Laporan saya" tab makes it active', () => {
    setupDefaults()
    render(<DashboardPage />)
    fireEvent.click(screen.getByRole('tab', { name: 'Laporan saya' }))
    expect(screen.getByRole('tab', { name: 'Laporan saya' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tab', { name: 'Cerita saya' })).toHaveAttribute('aria-selected', 'false')
  })

  // ── Tab Cerita saya (Req 13.7–13.9) ───────────────────────────────────────

  it('shows story titles in "Cerita saya" tab (Req 13.7)', () => {
    setupDefaults()
    render(<DashboardPage />)
    expect(screen.getByText('Cerita Pertamaku')).toBeInTheDocument()
  })

  it('shows "Unggah cerita" button in "Cerita saya" tab (Req 13.8)', () => {
    setupDefaults()
    render(<DashboardPage />)
    expect(screen.getByRole('button', { name: /Unggah cerita/i })).toBeInTheDocument()
  })

  it('"Unggah cerita" button opens ModalUnggah (Req 13.8)', () => {
    setupDefaults()
    render(<DashboardPage />)
    expect(screen.queryByTestId('modal-unggah')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Unggah cerita/i }))
    expect(screen.getByTestId('modal-unggah')).toBeInTheDocument()
  })

  it('closes ModalUnggah when onClose is called', () => {
    setupDefaults()
    render(<DashboardPage />)
    fireEvent.click(screen.getByRole('button', { name: /Unggah cerita/i }))
    expect(screen.getByTestId('modal-unggah')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Tutup modal/i }))
    expect(screen.queryByTestId('modal-unggah')).not.toBeInTheDocument()
  })

  it('shows empty state when no stories (Req 13.9)', () => {
    setupDefaults({ dashboard: { ...mockDashboard, stories: [] } })
    render(<DashboardPage />)
    expect(screen.getByText('Kamu belum mengunggah cerita.')).toBeInTheDocument()
  })

  // ── Tab Laporan saya (Req 13.10) ───────────────────────────────────────────

  it('shows reports in "Laporan saya" tab (Req 13.10)', () => {
    setupDefaults()
    render(<DashboardPage />)
    fireEvent.click(screen.getByRole('tab', { name: 'Laporan saya' }))
    expect(screen.getByText('Cerita')).toBeInTheDocument()
  })

  it('shows empty state text when no reports (Req 13.10)', () => {
    setupDefaults({ reports: [] })
    render(<DashboardPage />)
    fireEvent.click(screen.getByRole('tab', { name: 'Laporan saya' }))
    expect(screen.getByText('Kamu belum membuat laporan.')).toBeInTheDocument()
  })

  // ── Error state ────────────────────────────────────────────────────────────

  it('shows error banner when dashboard fetch fails', () => {
    setupDefaults({ dashboardError: new Error('Network error'), dashboard: null })
    render(<DashboardPage />)
    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(screen.getByText(/Gagal memuat dashboard/i)).toBeInTheDocument()
  })

  it('"Coba lagi" button in error state calls mutate', () => {
    const mutateMock = vi.fn()
    mockUseDashboard.mockReturnValue({
      dashboard: null,
      isLoading: false,
      error: new Error('Network error'),
      mutate: mutateMock,
    })
    mockUseMe.mockReturnValue({
      me: mockMe,
      isLoading: false,
      error: undefined,
      mutate: vi.fn(),
      hasPendingSanction: false,
    })
    mockUseMyReports.mockReturnValue({
      reports: [],
      isLoading: false,
      error: undefined,
      mutate: vi.fn(),
    })

    render(<DashboardPage />)
    fireEvent.click(screen.getByRole('button', { name: /Coba lagi/i }))
    expect(mutateMock).toHaveBeenCalledOnce()
  })

  // ── Loading state ──────────────────────────────────────────────────────────

  it('shows "Unggah cerita" button disabled while stories are loading (Req 13.8)', () => {
    setupDefaults({ isDashboardLoading: true, dashboard: null })
    render(<DashboardPage />)
    const btn = screen.getByRole('button', { name: /Unggah cerita/i })
    expect(btn).toBeDisabled()
  })

  // ── Data requirements (Req 13.14) ──────────────────────────────────────────

  it('calls useDashboard hook for story and stats data (Req 13.14)', () => {
    setupDefaults()
    render(<DashboardPage />)
    expect(mockUseDashboard).toHaveBeenCalled()
  })

  it('calls useMe hook for profile data (Req 13.14)', () => {
    setupDefaults()
    render(<DashboardPage />)
    expect(mockUseMe).toHaveBeenCalled()
  })

  it('calls useMyReports hook for reports data (Req 13.14)', () => {
    setupDefaults()
    render(<DashboardPage />)
    expect(mockUseMyReports).toHaveBeenCalled()
  })
})
