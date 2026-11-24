import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import PanelPenilaian from '@/components/box/PanelPenilaian'
import { useToast } from '@/components/ui/ToastProvider'

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

vi.mock('@/lib/api')
vi.mock('@/components/ui/ToastProvider', () => ({
  useToast: vi.fn(),
}))

const mockUseToast = vi.mocked(useToast)

// ---------------------------------------------------------------------------
// Setup
// ---------------------------------------------------------------------------

beforeEach(() => {
  vi.clearAllMocks()
  mockUseToast.mockReturnValue({ toast: vi.fn() })
})

// ---------------------------------------------------------------------------
// Keadaan C — penulis cerita
// Requirement 8.3: hanya teks bantu, tanpa form bintang, identitas, atau pesan baru
// ---------------------------------------------------------------------------

describe('PanelPenilaian Keadaan C — penulis', () => {
  function renderStateC() {
    return render(
      <PanelPenilaian
        publicId="cerita-789"
        userDisplayName="Ani Penulis"
        onReviewSubmitted={vi.fn()}
        isPenulis={true}
      />,
    )
  }

  it('renders helper text "Kamu bisa membalas pesan pembaca"', () => {
    renderStateC()
    expect(screen.getByText('Kamu bisa membalas pesan pembaca')).toBeInTheDocument()
  })

  it('does NOT render star rating form', () => {
    renderStateC()
    expect(screen.queryByRole('radiogroup', { name: /penilaian bintang/i })).not.toBeInTheDocument()
  })

  it('does NOT render identity KartuPilih options', () => {
    renderStateC()
    expect(screen.queryByRole('radio', { name: /sembunyikan identitasmu/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('radio', { name: /tampil dengan namamu/i })).not.toBeInTheDocument()
  })

  it('does NOT render "Kirim penilaian" button', () => {
    renderStateC()
    expect(screen.queryByRole('button', { name: /kirim penilaian/i })).not.toBeInTheDocument()
  })

  it('does NOT render "Kirim pesan" button', () => {
    renderStateC()
    expect(screen.queryByRole('button', { name: /kirim pesan/i })).not.toBeInTheDocument()
  })

  it('does NOT render a message textarea', () => {
    renderStateC()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  })

  it('renders inside the panel penilaian section', () => {
    renderStateC()
    const section = screen.getByRole('region', { name: /panel penilaian/i })
    expect(section).toBeInTheDocument()
    expect(section).toHaveTextContent('Kamu bisa membalas pesan pembaca')
  })
})

// ---------------------------------------------------------------------------
// Keadaan C — isPenulis overrides hasReview
// Even if the penulis somehow has a review, State C must still show
// ---------------------------------------------------------------------------

describe('PanelPenilaian Keadaan C — isPenulis takes priority over hasReview', () => {
  it('shows State C even when hasReview is true', () => {
    render(
      <PanelPenilaian
        publicId="cerita-789"
        userDisplayName="Ani Penulis"
        onReviewSubmitted={vi.fn()}
        isPenulis={true}
        hasReview={true}
        existingRating={4}
      />,
    )
    expect(screen.getByText('Kamu bisa membalas pesan pembaca')).toBeInTheDocument()
    expect(screen.queryByRole('img', { name: /penilaian 4 dari 5 bintang/i })).not.toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// Keadaan D — admin, belum menilai (State A form)
// Requirement 8.4: identik dengan Keadaan A
// ---------------------------------------------------------------------------

describe('PanelPenilaian Keadaan D — admin, hasReview: false', () => {
  function renderStateDAsA() {
    return render(
      <PanelPenilaian
        publicId="cerita-999"
        userDisplayName="Admin User"
        onReviewSubmitted={vi.fn()}
        isAdmin={true}
        hasReview={false}
      />,
    )
  }

  it('renders title "Bagaimana ceritanya?" (same as State A)', () => {
    renderStateDAsA()
    expect(screen.getByRole('heading', { name: /bagaimana ceritanya\?/i })).toBeInTheDocument()
  })

  it('renders interactive star rating radiogroup', () => {
    renderStateDAsA()
    expect(screen.getByRole('radiogroup', { name: /penilaian bintang/i })).toBeInTheDocument()
  })

  it('renders identity KartuPilih options', () => {
    renderStateDAsA()
    expect(
      screen.getByRole('radio', { name: /admin user tampil dengan namamu/i }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('radio', { name: /anonim sembunyikan identitasmu/i }),
    ).toBeInTheDocument()
  })

  it('renders "Kirim penilaian" button', () => {
    renderStateDAsA()
    expect(screen.getByRole('button', { name: /kirim penilaian/i })).toBeInTheDocument()
  })

  it('renders locked warning banner', () => {
    renderStateDAsA()
    expect(screen.getByText(/pilihan ini terkunci/i)).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// Keadaan D — admin, sudah menilai (State B form)
// Requirement 8.4: identik dengan Keadaan B
// ---------------------------------------------------------------------------

describe('PanelPenilaian Keadaan D — admin, hasReview: true', () => {
  function renderStateDAsB() {
    return render(
      <PanelPenilaian
        publicId="cerita-999"
        userDisplayName="Admin User"
        onReviewSubmitted={vi.fn()}
        isAdmin={true}
        hasReview={true}
        existingRating={5}
        existingIsAnonymous={false}
        anonNumber={null}
      />,
    )
  }

  it('renders readonly star display (same as State B)', () => {
    renderStateDAsB()
    expect(screen.getByRole('img', { name: /penilaian 5 dari 5 bintang/i })).toBeInTheDocument()
  })

  it('does NOT render interactive star radiogroup', () => {
    renderStateDAsB()
    expect(screen.queryByRole('radiogroup', { name: /penilaian bintang/i })).not.toBeInTheDocument()
  })

  it('renders locked identity stamp', () => {
    renderStateDAsB()
    expect(screen.getByText(/tampil dengan namamu/i)).toBeInTheDocument()
    expect(screen.getByText(/terkunci/i)).toBeInTheDocument()
  })

  it('renders textarea for message', () => {
    renderStateDAsB()
    expect(screen.getByRole('textbox', { name: /pesan/i })).toBeInTheDocument()
  })

  it('renders "Kirim pesan" button', () => {
    renderStateDAsB()
    expect(screen.getByRole('button', { name: /kirim pesan/i })).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// Regression — isPenulis=false, isAdmin=false still renders A/B normally
// ---------------------------------------------------------------------------

describe('PanelPenilaian — isPenulis=false, isAdmin=false defaults to A/B', () => {
  it('shows State A when both flags are false and hasReview is false', () => {
    render(
      <PanelPenilaian
        publicId="cerita-123"
        userDisplayName="Budi"
        onReviewSubmitted={vi.fn()}
        isPenulis={false}
        isAdmin={false}
        hasReview={false}
      />,
    )
    expect(screen.getByRole('button', { name: /kirim penilaian/i })).toBeInTheDocument()
  })

  it('shows State B when both flags are false and hasReview is true', () => {
    render(
      <PanelPenilaian
        publicId="cerita-123"
        userDisplayName="Budi"
        onReviewSubmitted={vi.fn()}
        isPenulis={false}
        isAdmin={false}
        hasReview={true}
        existingRating={3}
        existingIsAnonymous={false}
      />,
    )
    expect(screen.getByRole('button', { name: /kirim pesan/i })).toBeInTheDocument()
  })
})
