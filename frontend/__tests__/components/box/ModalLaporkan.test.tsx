import { describe, it, expect, vi, beforeEach, beforeAll } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import ModalLaporkan from '@/components/box/ModalLaporkan'
import { useToast } from '@/components/ui/ToastProvider'
import api from '@/lib/api'
import type { ReportReasonsItem } from '@/types/api'

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

vi.mock('@/lib/api')
vi.mock('@/components/ui/ToastProvider', () => ({
  useToast: vi.fn(),
}))

const mockApi = vi.mocked(api)
const mockUseToast = vi.mocked(useToast)

// AppError kelas asli untuk membuat error instances di test
let RealAppError: typeof import('@/lib/api').AppError

beforeAll(async () => {
  const actual = await vi.importActual<typeof import('@/lib/api')>('@/lib/api')
  RealAppError = actual.AppError
})

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const REASONS: ReportReasonsItem[] = [
  { code: 'spam', label: 'Spam atau iklan' },
  { code: 'adult_content', label: 'Konten dewasa / tidak sesuai usia' },
  { code: 'hate_speech', label: 'SARA atau ujaran kebencian' },
  { code: 'violence', label: 'Kekerasan atau ancaman' },
  { code: 'harassment', label: 'Pelecehan atau bullying' },
  { code: 'plagiarism', label: 'Plagiarisme / melanggar hak cipta' },
  { code: 'personal_data', label: 'Menyebarkan data pribadi' },
  { code: 'other', label: 'Lainnya' },
]

const BASE_PROPS = {
  open: true,
  onClose: vi.fn(),
  targetType: 'story' as const,
  targetId: 'story-abc',
  reasons: REASONS,
}

function renderModal(props = BASE_PROPS) {
  return render(<ModalLaporkan {...props} />)
}

// ---------------------------------------------------------------------------
// Setup
// ---------------------------------------------------------------------------

beforeEach(() => {
  vi.clearAllMocks()
  mockUseToast.mockReturnValue({ toast: vi.fn() })
  BASE_PROPS.onClose = vi.fn()
})

// ---------------------------------------------------------------------------
// 1. Render + judul sesuai targetType
// ---------------------------------------------------------------------------

describe('ModalLaporkan — render', () => {
  it('shows "Laporkan cerita" title for story target', () => {
    renderModal()
    expect(screen.getByRole('heading', { name: /laporkan cerita/i })).toBeInTheDocument()
  })

  it('shows "Laporkan pesan" title for message target', () => {
    renderModal({ ...BASE_PROPS, targetType: 'message' })
    expect(screen.getByRole('heading', { name: /laporkan pesan/i })).toBeInTheDocument()
  })

  it('renders all 8 reason options', () => {
    renderModal()
    for (const reason of REASONS) {
      expect(screen.getByText(reason.label)).toBeInTheDocument()
    }
  })

  it('renders note textarea', () => {
    renderModal()
    expect(screen.getByRole('textbox', { name: /catatan/i })).toBeInTheDocument()
  })

  it('does not render when open=false', () => {
    renderModal({ ...BASE_PROPS, open: false })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 2. Tombol Danger disabled sampai ≥1 alasan dipilih
// ---------------------------------------------------------------------------

describe('ModalLaporkan — submit button disabled state', () => {
  it('submit button is disabled when no reasons selected', () => {
    renderModal()
    const btn = screen.getByRole('button', { name: /laporkan/i })
    expect(btn).toBeDisabled()
  })

  it('submit button is enabled after selecting a reason', () => {
    renderModal()
    const spamOption = screen.getByText('Spam atau iklan').closest('[role="checkbox"]')!
    fireEvent.click(spamOption)
    const btn = screen.getByRole('button', { name: /laporkan/i })
    expect(btn).not.toBeDisabled()
  })

  it('submit button becomes disabled again when reason is deselected', () => {
    renderModal()
    const spamOption = screen.getByText('Spam atau iklan').closest('[role="checkbox"]')!
    fireEvent.click(spamOption) // select
    fireEvent.click(spamOption) // deselect
    const btn = screen.getByRole('button', { name: /laporkan/i })
    expect(btn).toBeDisabled()
  })
})

// ---------------------------------------------------------------------------
// 3. Textarea catatan wajib saat "Lainnya" dipilih
// ---------------------------------------------------------------------------

describe('ModalLaporkan — textarea required when "other" selected', () => {
  it('submit button is disabled when "Lainnya" selected but note empty', () => {
    renderModal()
    const otherOption = screen.getByText('Lainnya').closest('[role="checkbox"]')!
    fireEvent.click(otherOption)
    const btn = screen.getByRole('button', { name: /laporkan/i })
    expect(btn).toBeDisabled()
  })

  it('shows validation error message when "Lainnya" selected but note empty', () => {
    renderModal()
    const otherOption = screen.getByText('Lainnya').closest('[role="checkbox"]')!
    fireEvent.click(otherOption)
    expect(screen.getByText(/catatan wajib diisi/i)).toBeInTheDocument()
  })

  it('submit button is enabled when "Lainnya" selected and note filled', () => {
    renderModal()
    const otherOption = screen.getByText('Lainnya').closest('[role="checkbox"]')!
    fireEvent.click(otherOption)
    const textarea = screen.getByRole('textbox', { name: /catatan/i })
    fireEvent.change(textarea, { target: { value: 'Alasan lainnya yang jelas' } })
    const btn = screen.getByRole('button', { name: /laporkan/i })
    expect(btn).not.toBeDisabled()
  })

  it('placeholder shows as required when "Lainnya" is selected', () => {
    renderModal()
    const otherOption = screen.getByText('Lainnya').closest('[role="checkbox"]')!
    fireEvent.click(otherOption)
    const textarea = screen.getByRole('textbox', { name: /catatan/i })
    expect(textarea).toHaveAttribute('placeholder', expect.stringMatching(/wajib/i))
  })
})

// ---------------------------------------------------------------------------
// 4. Submit memanggil POST /reports dengan payload benar
// ---------------------------------------------------------------------------

describe('ModalLaporkan — POST /reports submission', () => {
  it('calls api.post with correct payload on submit', async () => {
    mockApi.post = vi.fn().mockResolvedValue({ data: {} })
    renderModal()

    const spamOption = screen.getByText('Spam atau iklan').closest('[role="checkbox"]')!
    fireEvent.click(spamOption)
    const violenceOption = screen.getByText('Kekerasan atau ancaman').closest('[role="checkbox"]')!
    fireEvent.click(violenceOption)

    const btn = screen.getByRole('button', { name: /laporkan/i })
    fireEvent.click(btn)

    await waitFor(() => {
      expect(mockApi.post).toHaveBeenCalledWith('/reports', {
        target_type: 'story',
        target_id: 'story-abc',
        reasons: ['spam', 'violence'],
        note: undefined,
      })
    })
  })

  it('includes note in payload when filled', async () => {
    mockApi.post = vi.fn().mockResolvedValue({ data: {} })
    renderModal()

    const spamOption = screen.getByText('Spam atau iklan').closest('[role="checkbox"]')!
    fireEvent.click(spamOption)
    const textarea = screen.getByRole('textbox', { name: /catatan/i })
    fireEvent.change(textarea, { target: { value: 'Ini catatan saya' } })

    fireEvent.click(screen.getByRole('button', { name: /laporkan/i }))

    await waitFor(() => {
      expect(mockApi.post).toHaveBeenCalledWith('/reports', expect.objectContaining({
        note: 'Ini catatan saya',
      }))
    })
  })

  it('shows success toast after successful submission', async () => {
    const toastFn = vi.fn()
    mockUseToast.mockReturnValue({ toast: toastFn })
    mockApi.post = vi.fn().mockResolvedValue({ data: {} })
    renderModal()

    const spamOption = screen.getByText('Spam atau iklan').closest('[role="checkbox"]')!
    fireEvent.click(spamOption)
    fireEvent.click(screen.getByRole('button', { name: /laporkan/i }))

    await waitFor(() => {
      expect(toastFn).toHaveBeenCalledWith(
        'Laporan terkirim. Kamu akan dapat kabar saat statusnya berubah.',
        'success',
      )
    })
  })

  it('calls onClose after successful submission', async () => {
    const onClose = vi.fn()
    mockApi.post = vi.fn().mockResolvedValue({ data: {} })
    renderModal({ ...BASE_PROPS, onClose })

    const spamOption = screen.getByText('Spam atau iklan').closest('[role="checkbox"]')!
    fireEvent.click(spamOption)
    fireEvent.click(screen.getByRole('button', { name: /laporkan/i }))

    await waitFor(() => {
      expect(onClose).toHaveBeenCalled()
    })
  })
})

// ---------------------------------------------------------------------------
// 5. Error 409 handling
// ---------------------------------------------------------------------------

describe('ModalLaporkan — error handling', () => {
  it('shows "Kamu sudah melaporkan ini" toast on 409 error', async () => {
    const toastFn = vi.fn()
    mockUseToast.mockReturnValue({ toast: toastFn })
    mockApi.post = vi.fn().mockRejectedValue(new RealAppError('DUPLICATE_REPORT', 'Already reported', 409))
    renderModal()

    const spamOption = screen.getByText('Spam atau iklan').closest('[role="checkbox"]')!
    fireEvent.click(spamOption)
    fireEvent.click(screen.getByRole('button', { name: /laporkan/i }))

    await waitFor(() => {
      expect(toastFn).toHaveBeenCalledWith('Kamu sudah melaporkan ini.', 'error')
    })
  })

  it('shows generic error toast on other errors', async () => {
    const toastFn = vi.fn()
    mockUseToast.mockReturnValue({ toast: toastFn })
    mockApi.post = vi.fn().mockRejectedValue(new RealAppError('SERVER_ERROR', 'Internal error', 500))
    renderModal()

    const spamOption = screen.getByText('Spam atau iklan').closest('[role="checkbox"]')!
    fireEvent.click(spamOption)
    fireEvent.click(screen.getByRole('button', { name: /laporkan/i }))

    await waitFor(() => {
      expect(toastFn).toHaveBeenCalledWith('Gagal mengirim laporan. Coba lagi.', 'error')
    })
  })

  it('closes modal on 409 error', async () => {
    const onClose = vi.fn()
    mockUseToast.mockReturnValue({ toast: vi.fn() })
    mockApi.post = vi.fn().mockRejectedValue(new RealAppError('DUPLICATE_REPORT', 'Already reported', 409))
    renderModal({ ...BASE_PROPS, onClose })

    const spamOption = screen.getByText('Spam atau iklan').closest('[role="checkbox"]')!
    fireEvent.click(spamOption)
    fireEvent.click(screen.getByRole('button', { name: /laporkan/i }))

    await waitFor(() => {
      expect(onClose).toHaveBeenCalled()
    })
  })
})
