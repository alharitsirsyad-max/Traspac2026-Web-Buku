/**
 * Tests for components/admin/ModalBlokir.tsx
 * Requirements: 16.8–16.10
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import ModalBlokir from '@/components/admin/ModalBlokir'

// ── Mocks ──────────────────────────────────────────────────────────────────────

const mockPost = vi.fn()
vi.mock('@/lib/api', () => ({
  default: {
    post: (...args: unknown[]) => mockPost(...args),
  },
}))

const mockToast = vi.fn()
vi.mock('@/components/ui/ToastProvider', () => ({
  useToast: () => ({ toast: mockToast }),
}))

// ── Helpers ────────────────────────────────────────────────────────────────────

interface RenderProps {
  isOpen?: boolean
  userId?: string
  userName?: string
  onClose?: () => void
  onSuccess?: () => void
}

function renderModal(props: RenderProps = {}) {
  const defaults = {
    isOpen: true,
    userId: 'user-42',
    userName: 'Budi Santoso',
    onClose: vi.fn(),
    onSuccess: vi.fn(),
    ...props,
  }
  render(<ModalBlokir {...defaults} />)
  return defaults
}

function selectJenis(label: string) {
  fireEvent.click(screen.getByText(label))
}

function selectWarning(label: string) {
  fireEvent.click(screen.getByText(label))
}

function fillAlasan(text: string) {
  const textarea = screen.getByPlaceholderText(/minimal 5 karakter/i)
  fireEvent.change(textarea, { target: { value: text } })
}

// ── Tests ──────────────────────────────────────────────────────────────────────

describe('ModalBlokir — visibility', () => {
  it('renders nothing when isOpen is false', () => {
    renderModal({ isOpen: false })
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('renders modal dialog when isOpen is true', () => {
    renderModal()
    expect(screen.getByRole('dialog')).toBeDefined()
  })

  it('displays userName in the modal title', () => {
    renderModal({ userName: 'Citra Dewi' })
    expect(screen.getByText(/Citra Dewi/)).toBeDefined()
  })
})

describe('ModalBlokir — durasi field visibility', () => {
  it('hides durasi field when no jenis selected', () => {
    renderModal()
    expect(screen.queryByLabelText(/Durasi blokir dalam jam/i)).toBeNull()
  })

  it('shows durasi field when Sementara selected', () => {
    renderModal()
    selectJenis('Sementara')
    expect(screen.getByLabelText(/Durasi blokir dalam jam/i)).toBeDefined()
  })

  it('hides durasi field when Permanen selected', () => {
    renderModal()
    selectJenis('Permanen')
    expect(screen.queryByLabelText(/Durasi blokir dalam jam/i)).toBeNull()
  })
})

describe('ModalBlokir — shortcut buttons', () => {
  it('sets durasi value when shortcut button clicked', () => {
    renderModal()
    selectJenis('Sementara')
    fireEvent.click(screen.getByText('24j'))
    const input = screen.getByLabelText(/Durasi blokir dalam jam/i) as HTMLInputElement
    expect(input.value).toBe('24')
  })

  it('renders all 5 shortcut buttons', () => {
    renderModal()
    selectJenis('Sementara')
    expect(screen.getByText('6j')).toBeDefined()
    expect(screen.getByText('12j')).toBeDefined()
    expect(screen.getByText('24j')).toBeDefined()
    expect(screen.getByText('72j')).toBeDefined()
    expect(screen.getByText('168j')).toBeDefined()
  })
})

describe('ModalBlokir — submit button disabled state', () => {
  it('is disabled initially (nothing filled)', () => {
    renderModal()
    const btn = screen.getByRole('button', { name: /jadwalkan blokir/i })
    expect(btn).toHaveProperty('disabled', true)
  })

  it('remains disabled when only jenis selected', () => {
    renderModal()
    selectJenis('Permanen')
    const btn = screen.getByRole('button', { name: /jadwalkan blokir/i })
    expect(btn).toHaveProperty('disabled', true)
  })

  it('remains disabled when alasan is too short', () => {
    renderModal()
    selectJenis('Permanen')
    fillAlasan('abc')
    selectWarning('30 menit')
    const btn = screen.getByRole('button', { name: /jadwalkan blokir/i })
    expect(btn).toHaveProperty('disabled', true)
  })

  it('is enabled when all required fields are filled (Permanen)', () => {
    renderModal()
    selectJenis('Permanen')
    fillAlasan('Melanggar aturan komunitas secara berulang')
    selectWarning('1 jam')
    const btn = screen.getByRole('button', { name: /jadwalkan blokir/i })
    expect(btn).toHaveProperty('disabled', false)
  })

  it('is disabled for Sementara when durasi not filled', () => {
    renderModal()
    selectJenis('Sementara')
    fillAlasan('Melanggar aturan komunitas secara berulang')
    selectWarning('30 menit')
    const btn = screen.getByRole('button', { name: /jadwalkan blokir/i })
    expect(btn).toHaveProperty('disabled', true)
  })

  it('is enabled for Sementara when all fields filled', () => {
    renderModal()
    selectJenis('Sementara')
    fireEvent.click(screen.getByText('24j'))
    fillAlasan('Melanggar aturan komunitas secara berulang')
    selectWarning('30 menit')
    const btn = screen.getByRole('button', { name: /jadwalkan blokir/i })
    expect(btn).toHaveProperty('disabled', false)
  })
})

describe('ModalBlokir — pratinjau waktu efektif', () => {
  it('shows dash when no warning period selected', () => {
    renderModal()
    expect(screen.getByTestId('effective-at-preview').textContent).toBe('—')
  })

  it('shows a date string when warning period selected', () => {
    renderModal()
    selectWarning('30 menit')
    const preview = screen.getByTestId('effective-at-preview').textContent ?? ''
    expect(preview).not.toBe('—')
    expect(preview.length).toBeGreaterThan(5)
  })
})

describe('ModalBlokir — API call', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('calls POST /admin/users/:id/sanctions with correct body (Permanen)', async () => {
    mockPost.mockResolvedValue({ data: {} })
    const { onSuccess, onClose } = renderModal({ userId: 'user-42' })

    selectJenis('Permanen')
    fillAlasan('Melanggar aturan komunitas secara berulang')
    selectWarning('1 jam')

    fireEvent.click(screen.getByRole('button', { name: /jadwalkan blokir/i }))

    await waitFor(() => {
      expect(mockPost).toHaveBeenCalledWith('/admin/users/user-42/sanctions', {
        type: 'permanent',
        reason: 'Melanggar aturan komunitas secara berulang',
        warning_minutes: 60,
      })
    })
    expect(onSuccess).toHaveBeenCalled()
    expect(onClose).toHaveBeenCalled()
  })

  it('calls POST with duration_hours for Sementara', async () => {
    mockPost.mockResolvedValue({ data: {} })
    renderModal({ userId: 'user-42' })

    selectJenis('Sementara')
    fireEvent.click(screen.getByText('72j'))
    fillAlasan('Melanggar aturan komunitas secara berulang')
    selectWarning('30 menit')

    fireEvent.click(screen.getByRole('button', { name: /jadwalkan blokir/i }))

    await waitFor(() => {
      expect(mockPost).toHaveBeenCalledWith('/admin/users/user-42/sanctions', {
        type: 'temporary',
        duration_hours: 72,
        reason: 'Melanggar aturan komunitas secara berulang',
        warning_minutes: 30,
      })
    })
  })

  it('shows success toast and calls onSuccess on success', async () => {
    mockPost.mockResolvedValue({ data: {} })
    const { onSuccess } = renderModal()

    selectJenis('Permanen')
    fillAlasan('Melanggar aturan komunitas secara berulang')
    selectWarning('30 menit')

    fireEvent.click(screen.getByRole('button', { name: /jadwalkan blokir/i }))

    await waitFor(() => {
      expect(mockToast).toHaveBeenCalledWith(expect.stringContaining('dijadwalkan'), 'success')
      expect(onSuccess).toHaveBeenCalled()
    })
  })

  it('shows error toast when API fails', async () => {
    mockPost.mockRejectedValue(new Error('Network error'))
    renderModal()

    selectJenis('Permanen')
    fillAlasan('Melanggar aturan komunitas secara berulang')
    selectWarning('30 menit')

    fireEvent.click(screen.getByRole('button', { name: /jadwalkan blokir/i }))

    await waitFor(() => {
      expect(mockToast).toHaveBeenCalledWith(expect.stringContaining('Gagal'), 'error')
    })
  })
})
