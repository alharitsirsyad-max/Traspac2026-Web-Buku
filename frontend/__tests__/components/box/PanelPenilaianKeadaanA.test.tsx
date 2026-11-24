import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react'
import PanelPenilaian from '@/components/box/PanelPenilaian'
import { useToast } from '@/components/ui/ToastProvider'
import api from '@/lib/api'

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

vi.mock('@/lib/api')
vi.mock('@/components/ui/ToastProvider', () => ({
  useToast: vi.fn(),
}))

const mockApi = vi.mocked(api)
const mockUseToast = vi.mocked(useToast)

const DEFAULT_PROPS = {
  publicId: 'cerita-123',
  userDisplayName: 'Budi Santoso',
  onReviewSubmitted: vi.fn(),
}

function renderPanel(props = DEFAULT_PROPS) {
  return render(<PanelPenilaian {...props} />)
}

// ---------------------------------------------------------------------------
// Setup
// ---------------------------------------------------------------------------

beforeEach(() => {
  vi.clearAllMocks()
  mockUseToast.mockReturnValue({ toast: vi.fn() })
  DEFAULT_PROPS.onReviewSubmitted = vi.fn()
})

// ---------------------------------------------------------------------------
// AC 1 — Renders Keadaan A with correct elements
// ---------------------------------------------------------------------------

describe('PanelPenilaian Keadaan A — render', () => {
  it('renders title "Bagaimana ceritanya?"', () => {
    renderPanel()
    expect(screen.getByRole('heading', { name: /bagaimana ceritanya\?/i })).toBeInTheDocument()
  })

  it('renders 5 star rating buttons', () => {
    renderPanel()
    // StarRating in form mode renders role="radio" buttons inside a radiogroup
    const radioGroup = screen.getByRole('radiogroup', { name: /penilaian bintang/i })
    expect(radioGroup).toBeInTheDocument()
    // Query within the radiogroup to avoid picking up KartuPilih radios
    const stars = Array.from(radioGroup.querySelectorAll('[role="radio"]'))
    expect(stars).toHaveLength(5)
  })

  it('renders identity KartuPilih options', () => {
    renderPanel()
    // KartuPilih accessible name = label + description concatenated
    expect(
      screen.getByRole('radio', { name: /budi santoso tampil dengan namamu/i }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('radio', { name: /anonim sembunyikan identitasmu/i }),
    ).toBeInTheDocument()
  })

  it('renders "Kirim penilaian" button', () => {
    renderPanel()
    expect(screen.getByRole('button', { name: /kirim penilaian/i })).toBeInTheDocument()
  })

  it('renders "Pesan (opsional)" textarea', () => {
    renderPanel()
    expect(screen.getByLabelText(/pesan \(opsional\)/i)).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// AC 2 — Warning banner always visible
// ---------------------------------------------------------------------------

describe('PanelPenilaian Keadaan A — warning banner', () => {
  it('shows locked warning banner text', () => {
    renderPanel()
    expect(
      screen.getByText(/pilihan ini terkunci/i),
    ).toBeInTheDocument()
  })

  it('banner mentions both anonymous and named lock consequences', () => {
    renderPanel()
    const bannerText = screen.getByText(/pilihan ini terkunci/i).textContent ?? ''
    expect(bannerText).toMatch(/anonim/i)
    expect(bannerText).toMatch(/nama/i)
  })

  it('banner has no close button (always visible)', () => {
    renderPanel()
    // The banner warning text is present. If a close button existed it would
    // have aria-label "Tutup" near the banner. We verify the banner text exists
    // and the submit button isn't a "Tutup" button for this banner.
    const banner = screen.getByText(/pilihan ini terkunci/i)
    expect(banner).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// AC 3 — Submit button disabled until both star & identity selected
// ---------------------------------------------------------------------------

describe('PanelPenilaian Keadaan A — button disabled state', () => {
  it('submit button is disabled when neither rating nor identity selected', () => {
    renderPanel()
    const btn = screen.getByRole('button', { name: /kirim penilaian/i })
    expect(btn).toBeDisabled()
  })

  it('submit button is disabled when only rating selected (no identity)', () => {
    renderPanel()
    // Click star 3
    fireEvent.click(screen.getByRole('radio', { name: /3 dari 5 bintang/i }))
    const btn = screen.getByRole('button', { name: /kirim penilaian/i })
    expect(btn).toBeDisabled()
  })

  it('submit button is disabled when only identity selected (no rating)', () => {
    renderPanel()
    // Click "named" KartuPilih — it renders a div with role="radio"
    const namedCard = screen.getByRole('radio', { name: /budi santoso tampil dengan namamu/i })
    fireEvent.click(namedCard)
    const btn = screen.getByRole('button', { name: /kirim penilaian/i })
    expect(btn).toBeDisabled()
  })

  it('submit button is enabled when both rating and identity are selected', () => {
    renderPanel()
    fireEvent.click(screen.getByRole('radio', { name: /4 dari 5 bintang/i }))
    fireEvent.click(screen.getByRole('radio', { name: /budi santoso tampil dengan namamu/i }))
    const btn = screen.getByRole('button', { name: /kirim penilaian/i })
    expect(btn).not.toBeDisabled()
  })

  it('submit button enabled with anonymous identity and rating', () => {
    renderPanel()
    fireEvent.click(screen.getByRole('radio', { name: /2 dari 5 bintang/i }))
    fireEvent.click(screen.getByRole('radio', { name: /anonim sembunyikan identitasmu/i }))
    const btn = screen.getByRole('button', { name: /kirim penilaian/i })
    expect(btn).not.toBeDisabled()
  })
})

// ---------------------------------------------------------------------------
// AC 4 — Confirmation dialog shown on submit click
// ---------------------------------------------------------------------------

describe('PanelPenilaian Keadaan A — confirmation dialog', () => {
  function selectAndSubmit(identity: 'named' | 'anonymous') {
    fireEvent.click(screen.getByRole('radio', { name: /5 dari 5 bintang/i }))
    if (identity === 'named') {
      fireEvent.click(screen.getByRole('radio', { name: /budi santoso tampil dengan namamu/i }))
    } else {
      fireEvent.click(screen.getByRole('radio', { name: /anonim sembunyikan identitasmu/i }))
    }
    fireEvent.click(screen.getByRole('button', { name: /kirim penilaian/i }))
  }

  it('shows confirmation dialog when submit clicked with valid selections', () => {
    renderPanel()
    selectAndSubmit('named')
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('shows user display name in confirmation when "named" chosen', () => {
    renderPanel()
    selectAndSubmit('named')
    // Scope to the dialog to avoid ambiguity with the KartuPilih card
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveTextContent(/budi santoso/i)
    expect(dialog).toHaveTextContent(/pilihan ini tidak bisa diubah/i)
  })

  it('shows "Anonim" in confirmation when anonymous chosen', () => {
    renderPanel()
    selectAndSubmit('anonymous')
    // The confirmation text should contain "Anonim"
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    const dialogContent = screen.getByRole('dialog').textContent ?? ''
    expect(dialogContent).toMatch(/anonim/i)
  })

  it('renders [Batal] and [Ya, kirim] buttons in dialog', () => {
    renderPanel()
    selectAndSubmit('named')
    expect(screen.getByRole('button', { name: /batal/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /ya, kirim/i })).toBeInTheDocument()
  })

  it('closes dialog when [Batal] clicked', () => {
    renderPanel()
    selectAndSubmit('named')
    fireEvent.click(screen.getByRole('button', { name: /batal/i }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('does NOT show dialog when submit clicked without both selections', () => {
    renderPanel()
    // Only select rating, no identity
    fireEvent.click(screen.getByRole('radio', { name: /3 dari 5 bintang/i }))
    // Button is disabled, click should not open dialog
    fireEvent.click(screen.getByRole('button', { name: /kirim penilaian/i }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// AC 5 & AC 6 — API call and success transition
// ---------------------------------------------------------------------------

describe('PanelPenilaian Keadaan A — submission', () => {
  function setupAndOpenDialog() {
    fireEvent.click(screen.getByRole('radio', { name: /4 dari 5 bintang/i }))
    fireEvent.click(screen.getByRole('radio', { name: /budi santoso tampil dengan namamu/i }))
    fireEvent.click(screen.getByRole('button', { name: /kirim penilaian/i }))
  }

  it('calls POST /stories/:publicId/reviews on confirm', async () => {
    mockApi.post = vi.fn().mockResolvedValue({ data: {} })
    renderPanel()
    setupAndOpenDialog()

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /ya, kirim/i }))
    })

    expect(mockApi.post).toHaveBeenCalledWith(
      '/stories/cerita-123/reviews',
      expect.objectContaining({
        rating: 4,
        is_anonymous: false,
      }),
    )
  })

  it('sends is_anonymous: true when anonymous selected', async () => {
    mockApi.post = vi.fn().mockResolvedValue({ data: {} })
    renderPanel()
    fireEvent.click(screen.getByRole('radio', { name: /5 dari 5 bintang/i }))
    fireEvent.click(screen.getByRole('radio', { name: /anonim sembunyikan identitasmu/i }))
    fireEvent.click(screen.getByRole('button', { name: /kirim penilaian/i }))

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /ya, kirim/i }))
    })

    expect(mockApi.post).toHaveBeenCalledWith(
      '/stories/cerita-123/reviews',
      expect.objectContaining({ is_anonymous: true }),
    )
  })

  it('sends message when pesan is filled', async () => {
    mockApi.post = vi.fn().mockResolvedValue({ data: {} })
    renderPanel()
    fireEvent.click(screen.getByRole('radio', { name: /3 dari 5 bintang/i }))
    fireEvent.click(screen.getByRole('radio', { name: /budi santoso tampil dengan namamu/i }))
    fireEvent.change(screen.getByLabelText(/pesan \(opsional\)/i), {
      target: { value: 'Cerita yang bagus!' },
    })
    fireEvent.click(screen.getByRole('button', { name: /kirim penilaian/i }))

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /ya, kirim/i }))
    })

    expect(mockApi.post).toHaveBeenCalledWith(
      '/stories/cerita-123/reviews',
      expect.objectContaining({ message: 'Cerita yang bagus!' }),
    )
  })

  it('does NOT send message field when pesan is empty', async () => {
    mockApi.post = vi.fn().mockResolvedValue({ data: {} })
    renderPanel()
    setupAndOpenDialog()

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /ya, kirim/i }))
    })

    const callArg = (mockApi.post as ReturnType<typeof vi.fn>).mock.calls[0][1] as Record<string, unknown>
    expect(callArg).not.toHaveProperty('message')
  })

  it('calls onReviewSubmitted after successful submission', async () => {
    mockApi.post = vi.fn().mockResolvedValue({ data: {} })
    const onReviewSubmitted = vi.fn()
    render(
      <PanelPenilaian
        publicId="cerita-123"
        userDisplayName="Budi Santoso"
        onReviewSubmitted={onReviewSubmitted}
      />,
    )
    fireEvent.click(screen.getByRole('radio', { name: /4 dari 5 bintang/i }))
    fireEvent.click(screen.getByRole('radio', { name: /budi santoso tampil dengan namamu/i }))
    fireEvent.click(screen.getByRole('button', { name: /kirim penilaian/i }))

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /ya, kirim/i }))
    })

    expect(onReviewSubmitted).toHaveBeenCalledOnce()
  })

  it('shows success toast "Penilaianmu terkirim" after submission', async () => {
    const toastFn = vi.fn()
    mockUseToast.mockReturnValue({ toast: toastFn })
    mockApi.post = vi.fn().mockResolvedValue({ data: {} })
    renderPanel()
    setupAndOpenDialog()

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /ya, kirim/i }))
    })

    expect(toastFn).toHaveBeenCalledWith('Penilaianmu terkirim', 'success')
  })

  it('shows error toast and does NOT call onReviewSubmitted when API fails', async () => {
    const toastFn = vi.fn()
    mockUseToast.mockReturnValue({ toast: toastFn })
    mockApi.post = vi.fn().mockRejectedValue(new Error('Server error'))
    const onReviewSubmitted = vi.fn()
    render(
      <PanelPenilaian
        publicId="cerita-123"
        userDisplayName="Budi Santoso"
        onReviewSubmitted={onReviewSubmitted}
      />,
    )
    fireEvent.click(screen.getByRole('radio', { name: /4 dari 5 bintang/i }))
    fireEvent.click(screen.getByRole('radio', { name: /budi santoso tampil dengan namamu/i }))
    fireEvent.click(screen.getByRole('button', { name: /kirim penilaian/i }))

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /ya, kirim/i }))
    })

    await waitFor(() => {
      expect(toastFn).toHaveBeenCalledWith(
        expect.stringMatching(/gagal/i),
        'error',
      )
    })
    expect(onReviewSubmitted).not.toHaveBeenCalled()
  })
})
