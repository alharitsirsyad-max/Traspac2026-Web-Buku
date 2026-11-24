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

// Props for State B — has_review: true, anonymous identity
const STATE_B_ANON_PROPS = {
  publicId: 'cerita-456',
  userDisplayName: 'Budi Santoso',
  onReviewSubmitted: vi.fn(),
  hasReview: true,
  existingRating: 4,
  existingIsAnonymous: true,
  anonNumber: 7,
}

// Props for State B — named identity
const STATE_B_NAMED_PROPS = {
  publicId: 'cerita-456',
  userDisplayName: 'Budi Santoso',
  onReviewSubmitted: vi.fn(),
  hasReview: true,
  existingRating: 3,
  existingIsAnonymous: false,
  anonNumber: null,
}

function renderStateB(props = STATE_B_ANON_PROPS) {
  return render(<PanelPenilaian {...props} />)
}

// ---------------------------------------------------------------------------
// Setup
// ---------------------------------------------------------------------------

beforeEach(() => {
  vi.clearAllMocks()
  mockUseToast.mockReturnValue({ toast: vi.fn() })
  STATE_B_ANON_PROPS.onReviewSubmitted = vi.fn()
  STATE_B_NAMED_PROPS.onReviewSubmitted = vi.fn()
})

// ---------------------------------------------------------------------------
// AC 10.7 — Renders State B when hasReview: true
// ---------------------------------------------------------------------------

describe('PanelPenilaian Keadaan B — render', () => {
  it('shows readonly star row with existing rating', () => {
    renderStateB()
    // StarRating readonly renders role="img"
    const stars = screen.getByRole('img', { name: /penilaian 4 dari 5 bintang/i })
    expect(stars).toBeInTheDocument()
  })

  it('does NOT render interactive star radio group', () => {
    renderStateB()
    expect(screen.queryByRole('radiogroup', { name: /penilaian bintang/i })).not.toBeInTheDocument()
  })

  it('shows locked anonymous identity stamp', () => {
    renderStateB(STATE_B_ANON_PROPS)
    expect(screen.getByText(/anonim #7/i)).toBeInTheDocument()
    expect(screen.getByText(/terkunci/i)).toBeInTheDocument()
  })

  it('shows locked named identity stamp', () => {
    renderStateB(STATE_B_NAMED_PROPS)
    expect(screen.getByText(/tampil dengan namamu/i)).toBeInTheDocument()
    expect(screen.getByText(/terkunci/i)).toBeInTheDocument()
  })

  it('renders textarea for message body', () => {
    renderStateB()
    expect(screen.getByRole('textbox', { name: /pesan/i })).toBeInTheDocument()
  })

  it('renders "Kirim pesan" button', () => {
    renderStateB()
    expect(screen.getByRole('button', { name: /kirim pesan/i })).toBeInTheDocument()
  })

  it('does NOT render "Kirim penilaian" button', () => {
    renderStateB()
    expect(screen.queryByRole('button', { name: /kirim penilaian/i })).not.toBeInTheDocument()
  })

  it('does NOT render identity KartuPilih options', () => {
    renderStateB()
    expect(screen.queryByRole('radio', { name: /sembunyikan identitasmu/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('radio', { name: /tampil dengan namamu/i })).not.toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// AC 10.8 — Textarea character counter (1–2000 chars)
// ---------------------------------------------------------------------------

describe('PanelPenilaian Keadaan B — textarea & character counter', () => {
  it('shows character counter starting at 0 / 2000', () => {
    renderStateB()
    expect(screen.getByText('0 / 2000')).toBeInTheDocument()
  })

  it('updates character counter as user types', () => {
    renderStateB()
    const textarea = screen.getByRole('textbox', { name: /pesan/i })
    fireEvent.change(textarea, { target: { value: 'Halo dunia!' } })
    expect(screen.getByText('11 / 2000')).toBeInTheDocument()
  })

  it('"Kirim pesan" button is disabled when textarea is empty', () => {
    renderStateB()
    const btn = screen.getByRole('button', { name: /kirim pesan/i })
    expect(btn).toBeDisabled()
  })

  it('"Kirim pesan" button is enabled when textarea has text', () => {
    renderStateB()
    const textarea = screen.getByRole('textbox', { name: /pesan/i })
    fireEvent.change(textarea, { target: { value: 'Cerita yang bagus!' } })
    const btn = screen.getByRole('button', { name: /kirim pesan/i })
    expect(btn).not.toBeDisabled()
  })
})

// ---------------------------------------------------------------------------
// AC 10.9 — POST /stories/:publicId/messages on submit
// ---------------------------------------------------------------------------

describe('PanelPenilaian Keadaan B — send message', () => {
  it('calls POST /stories/:publicId/messages with message body', async () => {
    mockApi.post = vi.fn().mockResolvedValue({ data: {} })
    renderStateB()

    const textarea = screen.getByRole('textbox', { name: /pesan/i })
    fireEvent.change(textarea, { target: { value: 'Cerita yang sangat bagus!' } })

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /kirim pesan/i }))
    })

    expect(mockApi.post).toHaveBeenCalledWith(
      '/stories/cerita-456/messages',
      expect.objectContaining({ body: 'Cerita yang sangat bagus!' }),
    )
  })

  it('clears textarea after successful submission', async () => {
    mockApi.post = vi.fn().mockResolvedValue({ data: {} })
    renderStateB()

    const textarea = screen.getByRole('textbox', { name: /pesan/i })
    fireEvent.change(textarea, { target: { value: 'Pesan saya' } })

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /kirim pesan/i }))
    })

    expect(textarea).toHaveValue('')
  })

  it('shows success toast "Pesan terkirim" after successful submission', async () => {
    const toastFn = vi.fn()
    mockUseToast.mockReturnValue({ toast: toastFn })
    mockApi.post = vi.fn().mockResolvedValue({ data: {} })
    renderStateB()

    const textarea = screen.getByRole('textbox', { name: /pesan/i })
    fireEvent.change(textarea, { target: { value: 'Bagus sekali!' } })

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /kirim pesan/i }))
    })

    expect(toastFn).toHaveBeenCalledWith('Pesan terkirim', 'success')
  })

  it('switches back to State A when REVIEW_REQUIRED error is returned', async () => {
    const { AppError } = await import('@/lib/api')
    mockApi.post = vi.fn().mockRejectedValue(new AppError('REVIEW_REQUIRED', 'Review required', 403))
    renderStateB()

    const textarea = screen.getByRole('textbox', { name: /pesan/i })
    fireEvent.change(textarea, { target: { value: 'Pesan saya' } })

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /kirim pesan/i }))
    })

    // After REVIEW_REQUIRED, State A should be shown: "Kirim penilaian" button appears
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /kirim penilaian/i })).toBeInTheDocument()
    })
  })

  it('shows error toast on other API errors', async () => {
    const toastFn = vi.fn()
    mockUseToast.mockReturnValue({ toast: toastFn })
    mockApi.post = vi.fn().mockRejectedValue(new Error('Server error'))
    renderStateB()

    const textarea = screen.getByRole('textbox', { name: /pesan/i })
    fireEvent.change(textarea, { target: { value: 'Pesan saya' } })

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /kirim pesan/i }))
    })

    await waitFor(() => {
      expect(toastFn).toHaveBeenCalledWith(expect.stringMatching(/gagal/i), 'error')
    })
  })

  it('button is in loading state while submitting', async () => {
    // Use a promise we can control
    let resolve!: () => void
    const pending = new Promise<{ data: unknown }>((res) => {
      resolve = () => res({ data: {} })
    })
    mockApi.post = vi.fn().mockReturnValue(pending)
    renderStateB()

    const textarea = screen.getByRole('textbox', { name: /pesan/i })
    fireEvent.change(textarea, { target: { value: 'Sedang kirim...' } })
    fireEvent.click(screen.getByRole('button', { name: /kirim pesan/i }))

    // While pending, button should be disabled
    expect(screen.getByRole('button', { name: /kirim pesan/i })).toBeDisabled()

    // Resolve the promise
    await act(async () => { resolve() })
  })
})

// ---------------------------------------------------------------------------
// State A still works when hasReview is false (regression guard)
// ---------------------------------------------------------------------------

describe('PanelPenilaian Keadaan A still renders when hasReview is false', () => {
  it('shows "Kirim penilaian" and star radiogroup when hasReview=false', () => {
    render(
      <PanelPenilaian
        publicId="cerita-123"
        userDisplayName="Budi"
        onReviewSubmitted={vi.fn()}
        hasReview={false}
      />,
    )
    expect(screen.getByRole('button', { name: /kirim penilaian/i })).toBeInTheDocument()
    expect(screen.getByRole('radiogroup', { name: /penilaian bintang/i })).toBeInTheDocument()
  })
})
