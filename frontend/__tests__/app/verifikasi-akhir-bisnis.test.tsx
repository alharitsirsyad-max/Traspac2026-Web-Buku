/**
 * __tests__/app/verifikasi-akhir-bisnis.test.tsx
 *
 * Task 46 — Verifikasi akhir bisnis (Requirements 17.5)
 *
 * Explicitly verifies the 8 business rules:
 * 1. Author does NOT see star form on their own story (isPenulis=true → Keadaan C)
 * 2. REVIEW_REQUIRED error on message send → show Keadaan A
 * 3. Anonymous warning banner always visible + confirmation dialog before first submit
 * 4. Modal upload field order: tampil sebagai → judul → genre → usia → PDF
 * 5. GET /stories/:publicId/read is NOT called on mount (view count only on click)
 * 6. Admin does NOT see "Unggah cerita" button anywhere (Navbar + BottomNav)
 * 7. Report status only advances forward (no backward button)
 * 8. Warning banner (BannerPeringatan) renders with active countdown
 */

import React from 'react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react'

// ── Mocks ─────────────────────────────────────────────────────────────────────

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>()
  const mockMethods = {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
    put: vi.fn(),
  }
  return {
    ...actual,
    api: mockMethods,
    default: mockMethods,
  }
})
vi.mock('@/components/ui/ToastProvider', () => ({
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useToast: vi.fn(),
}))
vi.mock('next/navigation', () => ({
  useRouter: vi.fn(() => ({ push: vi.fn(), replace: vi.fn() })),
  usePathname: vi.fn(() => '/'),
  useParams: vi.fn(() => ({})),
}))
vi.mock('@/hooks/useMe', () => ({
  useMe: vi.fn(() => ({ me: null, hasPendingSanction: false })),
}))
vi.mock('@/hooks/useAdminReportDetail', () => ({
  useAdminReportDetail: vi.fn(),
}))
vi.mock('@/components/notifikasi/LoncengNotifikasi', () => ({
  default: () => <div data-testid="lonceng" />,
}))

import { useToast } from '@/components/ui/ToastProvider'
import api from '@/lib/api'

const mockUseToast = vi.mocked(useToast)
const mockApi = vi.mocked(api)

beforeEach(() => {
  vi.clearAllMocks()
  mockUseToast.mockReturnValue({ toast: vi.fn() })
})

// ─────────────────────────────────────────────────────────────────────────────
// Rule 1: Author (isPenulis=true) does NOT see the star rating form
// ─────────────────────────────────────────────────────────────────────────────

describe('Rule 1 — Author does not see star form (Keadaan C)', () => {
  async function renderAsAuthor() {
    const { default: PanelPenilaian } = await import('@/components/box/PanelPenilaian')
    return render(
      <PanelPenilaian
        publicId="story-abc"
        userDisplayName="Penulis Cerita"
        onReviewSubmitted={vi.fn()}
        isPenulis={true}
      />,
    )
  }

  it('shows helper text instead of star form', async () => {
    await renderAsAuthor()
    expect(screen.getByText('Kamu bisa membalas pesan pembaca')).toBeInTheDocument()
  })

  it('does NOT render star rating radiogroup', async () => {
    await renderAsAuthor()
    expect(screen.queryByRole('radiogroup', { name: /penilaian bintang/i })).not.toBeInTheDocument()
  })

  it('does NOT render "Kirim penilaian" button', async () => {
    await renderAsAuthor()
    expect(screen.queryByRole('button', { name: /kirim penilaian/i })).not.toBeInTheDocument()
  })

  it('does NOT render identity selection options', async () => {
    await renderAsAuthor()
    expect(screen.queryByRole('radio', { name: /sembunyikan identitasmu/i })).not.toBeInTheDocument()
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// Rule 2: REVIEW_REQUIRED forces switch back to Keadaan A
// ─────────────────────────────────────────────────────────────────────────────

describe('Rule 2 — REVIEW_REQUIRED on message send switches to Keadaan A', () => {
  it('shows "Kirim penilaian" after REVIEW_REQUIRED error', async () => {
    // Import real AppError class (not mocked) for constructing the error
    const { AppError: RealAppError } = await import('@/lib/api')
    const { default: PanelPenilaian } = await import('@/components/box/PanelPenilaian')

    // Set up the mock to reject with REVIEW_REQUIRED
    api.post = vi.fn().mockRejectedValue(
      new RealAppError('REVIEW_REQUIRED', 'Review required', 403),
    )

    render(
      <PanelPenilaian
        publicId="story-abc"
        userDisplayName="Pembaca"
        onReviewSubmitted={vi.fn()}
        hasReview={true}
        existingRating={3}
        existingIsAnonymous={false}
      />,
    )

    // In State B: type a message and try to send
    const textarea = screen.getByRole('textbox', { name: /pesan/i })
    fireEvent.change(textarea, { target: { value: 'Pesan saya' } })

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /kirim pesan/i }))
    })

    // After REVIEW_REQUIRED, State A "Kirim penilaian" should appear
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /kirim penilaian/i })).toBeInTheDocument()
    })
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// Rule 3: Anonymous warning banner always visible + confirmation dialog
// ─────────────────────────────────────────────────────────────────────────────

describe('Rule 3 — Anonymous warning and confirmation dialog', () => {
  async function renderStateA() {
    const { default: PanelPenilaian } = await import('@/components/box/PanelPenilaian')
    return render(
      <PanelPenilaian
        publicId="story-abc"
        userDisplayName="Budi"
        onReviewSubmitted={vi.fn()}
      />,
    )
  }

  it('anonymous warning banner is visible without user interaction', async () => {
    await renderStateA()
    expect(screen.getByText(/pilihan ini terkunci/i)).toBeInTheDocument()
  })

  it('confirmation dialog appears before first submit', async () => {
    await renderStateA()
    fireEvent.click(screen.getByRole('radio', { name: /5 dari 5 bintang/i }))
    fireEvent.click(screen.getByRole('radio', { name: /budi tampil dengan namamu/i }))
    fireEvent.click(screen.getByRole('button', { name: /kirim penilaian/i }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByRole('dialog')).toHaveTextContent(/pilihan ini tidak bisa diubah/i)
  })

  it('confirmation dialog shows [Ya, kirim] and [Batal] buttons', async () => {
    await renderStateA()
    fireEvent.click(screen.getByRole('radio', { name: /5 dari 5 bintang/i }))
    fireEvent.click(screen.getByRole('radio', { name: /budi tampil dengan namamu/i }))
    fireEvent.click(screen.getByRole('button', { name: /kirim penilaian/i }))
    expect(screen.getByRole('button', { name: /ya, kirim/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /batal/i })).toBeInTheDocument()
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// Rule 4: Modal upload field order
// ─────────────────────────────────────────────────────────────────────────────

describe('Rule 4 — ModalUnggah desktop field order', () => {
  it('renders fields in correct order: tampil sebagai, judul, genre, usia, PDF', async () => {
    // ModalUnggah uses window.matchMedia for mobile detection — mock it for jsdom
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false, // simulate desktop
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    })

    // Mock genre API
    api.get = vi.fn().mockResolvedValue({ data: [] })

    const { default: ModalUnggah } = await import('@/components/cerita/ModalUnggah')
    const { default: ToastProvider } = await import('@/components/ui/ToastProvider')

    render(
      <ToastProvider>
        <ModalUnggah open={true} onClose={vi.fn()} />
      </ToastProvider>,
    )

    await waitFor(() => {
      // All 5 sections should be present in DOM
      expect(screen.getByText('Tampil sebagai')).toBeInTheDocument()
      expect(screen.getByLabelText(/judul cerita/i)).toBeInTheDocument()
      expect(screen.getByText('Genre')).toBeInTheDocument()
      expect(screen.getByText('Usia pembaca')).toBeInTheDocument()
      expect(screen.getByText(/klik atau seret berkas PDF/i)).toBeInTheDocument()
    })

    // Verify DOM order using all section labels in document order
    const allText = document.body.textContent ?? ''
    const tampilPos = allText.indexOf('Tampil sebagai')
    const judulPos = allText.indexOf('Judul cerita')
    const genrePos = allText.indexOf('Genre')
    const usiaPos = allText.indexOf('Usia pembaca')
    const pdfPos = allText.indexOf('Klik atau seret berkas PDF')

    expect(tampilPos).toBeLessThan(judulPos)
    expect(judulPos).toBeLessThan(genrePos)
    expect(genrePos).toBeLessThan(usiaPos)
    expect(usiaPos).toBeLessThan(pdfPos)
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// Rule 5: GET /read is NOT called on mount (only on button click)
// ─────────────────────────────────────────────────────────────────────────────

describe('Rule 5 — PembacaPDF does NOT fetch on mount', () => {
  it('does NOT call GET /stories/:id/read when component mounts', async () => {
    mockApi.get = vi.fn()
    const { default: PembacaPDF } = await import('@/components/box/PembacaPDF')
    render(<PembacaPDF publicId="story-abc" />)

    // Wait a tick to ensure no async calls were made
    await act(async () => {
      await new Promise((r) => setTimeout(r, 50))
    })

    expect(mockApi.get).not.toHaveBeenCalled()
  })

  it('renders "Baca cerita" button in idle state', async () => {
    const { default: PembacaPDF } = await import('@/components/box/PembacaPDF')
    render(<PembacaPDF publicId="story-abc" />)
    expect(screen.getByRole('button', { name: /baca cerita/i })).toBeInTheDocument()
  })

  it('calls GET /read only after button click', async () => {
    mockApi.get = vi.fn().mockResolvedValue({
      data: {
        presigned_url: 'https://r2.example.com/file.pdf',
        expires_at: new Date(Date.now() + 600_000).toISOString(),
      },
    })
    const { default: PembacaPDF } = await import('@/components/box/PembacaPDF')
    render(<PembacaPDF publicId="story-abc" />)

    expect(mockApi.get).not.toHaveBeenCalled()

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /baca cerita/i }))
    })

    expect(mockApi.get).toHaveBeenCalledWith('/stories/story-abc/read')
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// Rule 6: Admin does NOT see "Unggah cerita" button
// ─────────────────────────────────────────────────────────────────────────────

describe('Rule 6 — Admin does not see upload button (Navbar)', () => {
  const adminUser = {
    id: 'admin-1',
    email: 'admin@buku.id',
    display_name: 'Admin',
    bio: '',
    avatar_url: null,
    role: 'admin' as const,
    pending_sanction: null,
  }

  const userUser = {
    id: 'user-1',
    email: 'user@buku.id',
    display_name: 'User',
    bio: '',
    avatar_url: null,
    role: 'user' as const,
    pending_sanction: null,
  }

  it('admin does NOT see "Unggah cerita" link in Navbar', async () => {
    const { default: Navbar } = await import('@/components/layout/Navbar')
    render(<Navbar me={adminUser} />)
    expect(screen.queryByRole('link', { name: /unggah cerita/i })).not.toBeInTheDocument()
  })

  it('user DOES see "Unggah cerita" link in Navbar', async () => {
    const { default: Navbar } = await import('@/components/layout/Navbar')
    render(<Navbar me={userUser} />)
    expect(screen.getByRole('link', { name: /unggah cerita/i })).toBeInTheDocument()
  })

  it('admin does NOT see "Unggah" item in BottomNav', async () => {
    const { default: BottomNav } = await import('@/components/layout/BottomNav')
    render(<BottomNav me={adminUser} />)
    expect(screen.queryByRole('link', { name: /unggah/i })).not.toBeInTheDocument()
  })

  it('user DOES see "Unggah" item in BottomNav', async () => {
    const { default: BottomNav } = await import('@/components/layout/BottomNav')
    render(<BottomNav me={userUser} />)
    expect(screen.getByRole('link', { name: /unggah/i })).toBeInTheDocument()
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// Rule 7: Report status only advances forward
// ─────────────────────────────────────────────────────────────────────────────

describe('Rule 7 — Report status only advances forward', () => {
  const makeReport = (status: 'pending' | 'processing' | 'resolved') => ({
    id: 'report-1',
    status,
    created_at: new Date().toISOString(),
    target_type: 'story' as const,
    target_story: null,
    target_message: null,
    target_author: { id: 'user-1', display_name: 'Penulis', email: 'p@buku.id', avatar_url: null },
    reporter_id: 'rep-1',
    reporter: { display_name: 'Pelapor', avatar_url: null },
    reasons: ['spam'],
    note: null,
    status_history: [],
  })

  it('pending status shows "Proses laporan" but NOT "Tandai selesai"', async () => {
    const { DetailLaporan } = await import('@/components/admin/DetailLaporan')
    render(
      <DetailLaporan
        report={makeReport('pending')}
        onUpdateReportStatus={vi.fn()}
        onUpdateStoryStatus={vi.fn()}
        onUpdateMessageStatus={vi.fn()}
        onBlockUser={vi.fn()}
      />,
    )
    expect(screen.getByRole('button', { name: /proses laporan/i })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /tandai selesai/i })).not.toBeInTheDocument()
  })

  it('processing status shows "Tandai selesai" but NOT "Proses laporan"', async () => {
    const { DetailLaporan } = await import('@/components/admin/DetailLaporan')
    render(
      <DetailLaporan
        report={makeReport('processing')}
        onUpdateReportStatus={vi.fn()}
        onUpdateStoryStatus={vi.fn()}
        onUpdateMessageStatus={vi.fn()}
        onBlockUser={vi.fn()}
      />,
    )
    expect(screen.getByRole('button', { name: /tandai selesai/i })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /proses laporan/i })).not.toBeInTheDocument()
  })

  it('resolved status shows no action buttons', async () => {
    const { DetailLaporan } = await import('@/components/admin/DetailLaporan')
    render(
      <DetailLaporan
        report={makeReport('resolved')}
        onUpdateReportStatus={vi.fn()}
        onUpdateStoryStatus={vi.fn()}
        onUpdateMessageStatus={vi.fn()}
        onBlockUser={vi.fn()}
      />,
    )
    expect(screen.queryByRole('button', { name: /proses laporan/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /tandai selesai/i })).not.toBeInTheDocument()
    expect(screen.getByText(/laporan ini sudah selesai/i)).toBeInTheDocument()
  })

  it('shows "Status tidak bisa dikembalikan" notice', async () => {
    const { DetailLaporan } = await import('@/components/admin/DetailLaporan')
    render(
      <DetailLaporan
        report={makeReport('pending')}
        onUpdateReportStatus={vi.fn()}
        onUpdateStoryStatus={vi.fn()}
        onUpdateMessageStatus={vi.fn()}
        onBlockUser={vi.fn()}
      />,
    )
    expect(screen.getByText(/status tidak bisa dikembalikan/i)).toBeInTheDocument()
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// Rule 8: BannerPeringatan renders with countdown
// ─────────────────────────────────────────────────────────────────────────────

describe('Rule 8 — BannerPeringatan renders with active countdown', () => {
  const futureSanction = {
    reason: 'Pelanggaran aturan',
    effective_at: new Date(Date.now() + 3_600_000).toISOString(), // 1 hour from now
    expires_at: new Date(Date.now() + 7 * 24 * 3_600_000).toISOString(),
    type: 'temporary' as const,
  }

  it('renders warning title "Akunmu akan diblokir"', async () => {
    const { default: BannerPeringatan } = await import('@/components/layout/BannerPeringatan')
    render(<BannerPeringatan sanction={futureSanction} />)
    expect(screen.getByText(/akunmu akan diblokir/i)).toBeInTheDocument()
  })

  it('renders the sanction reason', async () => {
    const { default: BannerPeringatan } = await import('@/components/layout/BannerPeringatan')
    render(<BannerPeringatan sanction={futureSanction} />)
    expect(screen.getByText(/pelanggaran aturan/i)).toBeInTheDocument()
  })

  it('renders countdown display in hh:mm:ss format', async () => {
    const { default: BannerPeringatan } = await import('@/components/layout/BannerPeringatan')
    render(<BannerPeringatan sanction={futureSanction} />)
    const countdown = screen.getByTestId('countdown')
    expect(countdown).toBeInTheDocument()
    // Format: nn:nn:nn
    expect(countdown.textContent).toMatch(/^\d{2}:\d{2}:\d{2}$/)
  })

  it('countdown shows non-zero time for future effective_at', async () => {
    const { default: BannerPeringatan } = await import('@/components/layout/BannerPeringatan')
    render(<BannerPeringatan sanction={futureSanction} />)
    const countdown = screen.getByTestId('countdown')
    expect(countdown.textContent).not.toBe('00:00:00')
  })

  it('renders dismiss button (dismissable per session)', async () => {
    const { default: BannerPeringatan } = await import('@/components/layout/BannerPeringatan')
    render(<BannerPeringatan sanction={futureSanction} />)
    expect(screen.getByRole('button', { name: /sembunyikan peringatan/i })).toBeInTheDocument()
  })

  it('banner uses role="alert" for screen readers', async () => {
    const { default: BannerPeringatan } = await import('@/components/layout/BannerPeringatan')
    render(<BannerPeringatan sanction={futureSanction} />)
    expect(screen.getByRole('alert')).toBeInTheDocument()
  })
})
