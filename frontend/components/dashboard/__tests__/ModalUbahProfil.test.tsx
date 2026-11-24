/**
 * Tests for ModalUbahProfil component
 * Requirements: 13.3–13.5
 */

import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import ModalUbahProfil from '@/components/dashboard/ModalUbahProfil'

// ---------------------------------------------------------------------------
// Mocks — declared at module level (before any test code)
// ---------------------------------------------------------------------------

// vi.mock is hoisted to the top of the file; factories must be pure
vi.mock('@/components/ui/ToastProvider', () => ({
  useToast: () => ({ toast: vi.fn() }),
}))

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>()
  return {
    ...actual,
    api: {
      post: vi.fn(),
      patch: vi.fn(),
      get: vi.fn(),
      put: vi.fn(),
      delete: vi.fn(),
    },
  }
})

// ---------------------------------------------------------------------------
// Helpers — import mocked modules AFTER the vi.mock() declarations so we get
// the mocked version
// ---------------------------------------------------------------------------

import { api } from '@/lib/api'
import { useToast } from '@/components/ui/ToastProvider'

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const DEFAULT_PROPS = {
  open: true,
  onClose: vi.fn(),
  initialName: 'Budi Santoso',
  initialBio: 'Penulis cerita',
  currentAvatarUrl: null,
  userId: 'user-123',
  onSaved: vi.fn(),
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('ModalUbahProfil — render', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders the modal title', () => {
    render(<ModalUbahProfil {...DEFAULT_PROPS} />)
    expect(screen.getByRole('dialog')).toBeTruthy()
    expect(screen.getByText('Ubah profil')).toBeTruthy()
  })

  it('pre-fills name input with initialName', () => {
    render(<ModalUbahProfil {...DEFAULT_PROPS} />)
    const input = screen.getByLabelText('Nama tampilan') as HTMLInputElement
    expect(input.value).toBe('Budi Santoso')
  })

  it('pre-fills bio textarea with initialBio', () => {
    render(<ModalUbahProfil {...DEFAULT_PROPS} />)
    const textarea = screen.getByLabelText('Bio') as HTMLTextAreaElement
    expect(textarea.value).toBe('Penulis cerita')
  })

  it('renders "Pilih foto" button', () => {
    render(<ModalUbahProfil {...DEFAULT_PROPS} />)
    expect(screen.getByRole('button', { name: 'Pilih foto' })).toBeTruthy()
  })

  it('renders Simpan and Batal buttons', () => {
    render(<ModalUbahProfil {...DEFAULT_PROPS} />)
    expect(screen.getByRole('button', { name: 'Simpan' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Batal' })).toBeTruthy()
  })

  it('does not render when open=false', () => {
    render(<ModalUbahProfil {...DEFAULT_PROPS} open={false} />)
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})

describe('ModalUbahProfil — name validation', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows error when name is too short on save', async () => {
    render(<ModalUbahProfil {...DEFAULT_PROPS} initialName="A" />)

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Simpan' }))
    })

    expect(screen.getByText('Nama minimal 2 karakter')).toBeTruthy()
    expect(vi.mocked(api.patch)).not.toHaveBeenCalled()
  })

  it('shows error when name exceeds 50 chars on save', async () => {
    const longName = 'A'.repeat(51)
    render(<ModalUbahProfil {...DEFAULT_PROPS} initialName={longName} />)

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Simpan' }))
    })

    expect(screen.getByText('Nama maksimal 50 karakter')).toBeTruthy()
    expect(vi.mocked(api.patch)).not.toHaveBeenCalled()
  })

  it('clears error when user fixes the name', async () => {
    render(<ModalUbahProfil {...DEFAULT_PROPS} initialName="A" />)

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Simpan' }))
    })
    expect(screen.getByText('Nama minimal 2 karakter')).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Nama tampilan'), {
      target: { value: 'Budi' },
    })
    expect(screen.queryByText('Nama minimal 2 karakter')).toBeNull()
  })
})

describe('ModalUbahProfil — profile save (name + bio only)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(api.patch).mockResolvedValue({ data: {} })
  })

  it('calls PATCH /me/profile with trimmed name and bio', async () => {
    render(<ModalUbahProfil {...DEFAULT_PROPS} />)

    fireEvent.change(screen.getByLabelText('Nama tampilan'), {
      target: { value: '  Dina Rahayu  ' },
    })
    fireEvent.change(screen.getByLabelText('Bio'), {
      target: { value: ' Pembaca setia ' },
    })

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Simpan' }))
    })

    await waitFor(() => {
      expect(vi.mocked(api.patch)).toHaveBeenCalledWith('/me/profile', {
        display_name: 'Dina Rahayu',
        bio: 'Pembaca setia',
      })
    })
  })

  it('calls onSaved after successful save', async () => {
    const onSaved = vi.fn()
    render(<ModalUbahProfil {...DEFAULT_PROPS} onSaved={onSaved} />)

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Simpan' }))
    })

    await waitFor(() => {
      expect(onSaved).toHaveBeenCalled()
    })
  })
})

describe('ModalUbahProfil — avatar preview', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // Stub URL.createObjectURL for jsdom
    vi.stubGlobal('URL', {
      createObjectURL: vi.fn(() => 'blob:mock-preview'),
      revokeObjectURL: vi.fn(),
    })
  })

  it('shows filename after file is selected', () => {
    render(<ModalUbahProfil {...DEFAULT_PROPS} />)

    const fileInput = screen.getByLabelText('Upload foto profil') as HTMLInputElement
    const file = new File(['data'], 'photo.jpg', { type: 'image/jpeg' })

    fireEvent.change(fileInput, { target: { files: [file] } })

    expect(screen.getByText('photo.jpg')).toBeTruthy()
  })

  it('calls URL.createObjectURL when a file is selected', () => {
    render(<ModalUbahProfil {...DEFAULT_PROPS} />)

    const fileInput = screen.getByLabelText('Upload foto profil') as HTMLInputElement
    const file = new File(['data'], 'photo.jpg', { type: 'image/jpeg' })

    fireEvent.change(fileInput, { target: { files: [file] } })

    expect(URL.createObjectURL).toHaveBeenCalledWith(file)
  })
})

describe('ModalUbahProfil — avatar upload flow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.stubGlobal('URL', {
      createObjectURL: vi.fn(() => 'blob:mock-preview'),
      revokeObjectURL: vi.fn(),
    })
    // Step 1: upload-url returns presigned URL + key
    vi.mocked(api.post).mockImplementation((path: string) => {
      if (path === '/me/avatar/upload-url') {
        return Promise.resolve({
          data: { presigned_url: 'https://r2.example.com/upload', key: 'avatars/abc.jpg' },
        })
      }
      // Step 3: /me/avatar confirmation
      return Promise.resolve({ data: {} })
    })
    // Step 2: PUT to R2 succeeds (uses global fetch, not api wrapper)
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 200 }))
    // PATCH profile
    vi.mocked(api.patch).mockResolvedValue({ data: {} })
  })

  it('runs the full presigned upload flow when a file is selected', async () => {
    render(<ModalUbahProfil {...DEFAULT_PROPS} />)

    const fileInput = screen.getByLabelText('Upload foto profil') as HTMLInputElement
    const file = new File(['imgdata'], 'avatar.png', { type: 'image/png' })

    fireEvent.change(fileInput, { target: { files: [file] } })

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Simpan' }))
    })

    await waitFor(() => {
      // Step 1: POST upload-url
      expect(vi.mocked(api.post)).toHaveBeenCalledWith(
        '/me/avatar/upload-url',
        expect.objectContaining({ content_type: 'image/png' }),
      )
      // Step 2: PUT to R2
      expect(fetch).toHaveBeenCalledWith(
        'https://r2.example.com/upload',
        expect.objectContaining({ method: 'PUT', body: file }),
      )
      // Step 3: POST /me/avatar with key
      expect(vi.mocked(api.post)).toHaveBeenCalledWith('/me/avatar', {
        key: 'avatars/abc.jpg',
      })
      // Step 4: PATCH profile
      expect(vi.mocked(api.patch)).toHaveBeenCalled()
    })
  })

  it('does NOT call PATCH /me/profile after a cancelled upload', async () => {
    // Simulate abort: fetch throws AbortError
    // DOMException('message', 'AbortError') sets name = 'AbortError' via the constructor
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(new DOMException('Aborted', 'AbortError')),
    )

    render(<ModalUbahProfil {...DEFAULT_PROPS} />)

    const fileInput = screen.getByLabelText('Upload foto profil') as HTMLInputElement
    const file = new File(['data'], 'photo.jpg', { type: 'image/jpeg' })
    fireEvent.change(fileInput, { target: { files: [file] } })

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Simpan' }))
    })

    await waitFor(() => {
      expect(vi.mocked(api.patch)).not.toHaveBeenCalled()
    })
  })
})
