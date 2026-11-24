import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react'
import Modal from '@/components/ui/Modal'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function renderModal(overrides: Partial<Parameters<typeof Modal>[0]> = {}) {
  const onClose = vi.fn()
  const props: Parameters<typeof Modal>[0] = {
    open: true,
    onClose,
    title: 'Judul Modal',
    children: <p>Konten modal</p>,
    ...overrides,
  }
  const utils = render(<Modal {...props} />)
  return { ...utils, onClose }
}

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------

describe('Modal — rendering', () => {
  it('does not render when open=false', () => {
    renderModal({ open: false })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('renders title when open', () => {
    renderModal({ title: 'Halo Dunia' })
    expect(screen.getByText('Halo Dunia')).toBeInTheDocument()
  })

  it('renders children content', () => {
    renderModal({ children: <p data-testid="child">Isi</p> })
    expect(screen.getByTestId('child')).toBeInTheDocument()
  })

  it('renders footer when provided', () => {
    renderModal({
      footer: (
        <>
          <button>Batal</button>
          <button>Simpan</button>
        </>
      ),
    })
    expect(screen.getByText('Batal')).toBeInTheDocument()
    expect(screen.getByText('Simpan')).toBeInTheDocument()
  })

  it('does not render footer when not provided', () => {
    renderModal()
    expect(screen.queryByText('Batal')).not.toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// Accessibility attributes
// ---------------------------------------------------------------------------

describe('Modal — accessibility', () => {
  it('has role="dialog"', () => {
    renderModal()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('has aria-modal="true"', () => {
    renderModal()
    expect(screen.getByRole('dialog')).toHaveAttribute('aria-modal', 'true')
  })

  it('aria-labelledby links to the title element', () => {
    renderModal({ title: 'Judul Unik' })
    const dialog = screen.getByRole('dialog')
    const labelledBy = dialog.getAttribute('aria-labelledby')
    expect(labelledBy).toBeTruthy()
    const labelledEl = document.getElementById(labelledBy!)
    expect(labelledEl).toBeInTheDocument()
    expect(labelledEl).toHaveTextContent('Judul Unik')
  })

  it('close button has accessible label', () => {
    renderModal()
    expect(screen.getByLabelText('Tutup')).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// Close interactions
// ---------------------------------------------------------------------------

describe('Modal — close interactions', () => {
  it('Esc key calls onClose', () => {
    const { onClose } = renderModal()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('Esc key does NOT call onClose when closeOnEsc=false', () => {
    const { onClose } = renderModal({ closeOnEsc: false })
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).not.toHaveBeenCalled()
  })

  it('close button (X) calls onClose', () => {
    const { onClose } = renderModal()
    fireEvent.click(screen.getByLabelText('Tutup'))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('overlay click calls onClose', () => {
    const { onClose, container } = renderModal()
    const overlay = container.querySelector('.buku-modal-overlay') as HTMLElement
    fireEvent.click(overlay)
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('click inside modal does NOT call onClose', () => {
    const { onClose } = renderModal({ children: <button data-testid="inner-btn">OK</button> })
    fireEvent.click(screen.getByTestId('inner-btn'))
    expect(onClose).not.toHaveBeenCalled()
  })
})

// ---------------------------------------------------------------------------
// Focus management
// ---------------------------------------------------------------------------

describe('Modal — focus management', () => {
  it('focuses first focusable element on open', async () => {
    renderModal({
      children: (
        <>
          <button data-testid="btn-a">A</button>
          <button data-testid="btn-b">B</button>
        </>
      ),
    })

    // The close button is the first focusable element in the header
    // btn-a is the next one. requestAnimationFrame is used in the component,
    // so we use waitFor to wait for focus to be set.
    await waitFor(() => {
      expect(screen.getByLabelText('Tutup')).toHaveFocus()
    })
  })

  it('restores focus to trigger element on close', () => {
    const trigger = document.createElement('button')
    trigger.id = 'trigger'
    document.body.appendChild(trigger)
    trigger.focus()
    expect(trigger).toHaveFocus()

    const { unmount } = render(
      <Modal open onClose={vi.fn()} title="Test">
        <p>Konten</p>
      </Modal>,
    )
    unmount()

    // After unmount, focus should be back on the trigger
    expect(trigger).toHaveFocus()
    document.body.removeChild(trigger)
  })

  it('Tab cycles within modal — Shift+Tab from first wraps to last', () => {
    renderModal({
      children: (
        <>
          <button data-testid="btn-a">A</button>
          <button data-testid="btn-b">B</button>
        </>
      ),
    })

    // The close button is the first focusable, btn-b is the last
    const closeBtn = screen.getByLabelText('Tutup')
    const btnB = screen.getByTestId('btn-b')

    // Focus the first focusable (close button), then Shift+Tab should wrap to last (btn-b)
    closeBtn.focus()
    expect(closeBtn).toHaveFocus()

    act(() => {
      fireEvent.keyDown(document, { key: 'Tab', shiftKey: true })
    })
    expect(btnB).toHaveFocus()
  })

  it('Tab from last wraps to first', () => {
    renderModal({
      children: (
        <>
          <button data-testid="btn-a">A</button>
          <button data-testid="btn-b">B</button>
        </>
      ),
    })

    // The close button is the first focusable, btn-b is the last
    const closeBtn = screen.getByLabelText('Tutup')
    const btnB = screen.getByTestId('btn-b')

    // Focus the last button, then Tab should wrap to first (close button)
    btnB.focus()
    expect(btnB).toHaveFocus()

    act(() => {
      fireEvent.keyDown(document, { key: 'Tab' })
    })
    expect(closeBtn).toHaveFocus()
  })

  it('focuses close button when no other focusable elements exist', async () => {
    renderModal({ children: <p>Tidak ada elemen interaktif</p> })

    // The close button is the first (and only) focusable element
    await waitFor(() => {
      expect(screen.getByLabelText('Tutup')).toHaveFocus()
    })
  })
})

// ---------------------------------------------------------------------------
// Visual styling — all values from CSS variables
// ---------------------------------------------------------------------------

describe('Modal — styling uses CSS variables', () => {
  it('modal container has surface background', () => {
    renderModal()
    const dialog = screen.getByRole('dialog')
    expect(dialog.style.backgroundColor).toBe('var(--surface)')
  })

  it('modal container has border 2px ink', () => {
    renderModal()
    const dialog = screen.getByRole('dialog')
    expect(dialog.style.borderWidth).toBe('2px')
    expect(dialog.style.borderStyle).toBe('solid')
    expect(dialog.style.borderColor).toBe('var(--ink)')
  })

  it('modal container has radius-lg', () => {
    renderModal()
    expect(screen.getByRole('dialog').style.borderRadius).toBe('var(--radius-lg)')
  })

  it('modal container has shadow-lg', () => {
    renderModal()
    expect(screen.getByRole('dialog').style.boxShadow).toBe('var(--shadow-lg)')
  })

  it('overlay has rgba background without blur', () => {
    const { container } = renderModal()
    const overlay = container.querySelector('.buku-modal-overlay') as HTMLElement
    expect(overlay.style.backgroundColor).toBe('rgba(31, 30, 28, 0.55)')
    expect(overlay.style.backdropFilter).toBeFalsy()
  })

  it('title uses text-2xl font size', () => {
    renderModal({ title: 'Test Judul' })
    expect(screen.getByText('Test Judul').style.fontSize).toBe('var(--text-2xl)')
  })

  it('size sm applies smaller max-width', () => {
    renderModal({ size: 'sm' })
    const dialog = screen.getByRole('dialog')
    expect(dialog.style.maxWidth).toContain('var(--space-9)')
  })

  it('size lg applies larger max-width', () => {
    renderModal({ size: 'lg' })
    expect(screen.getByRole('dialog').style.maxWidth).toContain('800px')
  })
})

// ---------------------------------------------------------------------------
// className passthrough
// ---------------------------------------------------------------------------

describe('Modal — className passthrough', () => {
  it('merges extra className on modal container', () => {
    renderModal({ className: 'custom-modal-class' })
    expect(screen.getByRole('dialog')).toHaveClass('custom-modal-class')
  })

  it('works without className', () => {
    renderModal()
    const dialog = screen.getByRole('dialog')
    expect(dialog.className).toContain('buku-modal-container')
  })
})

// ---------------------------------------------------------------------------
// Responsive — fullScreenMobile prop (Task 42)
// ---------------------------------------------------------------------------

describe('Modal — fullScreenMobile prop', () => {
  it('adds buku-modal-fullscreen class on overlay when fullScreenMobile=true', () => {
    const { container } = renderModal({ fullScreenMobile: true })
    const overlay = container.querySelector('.buku-modal-overlay') as HTMLElement
    expect(overlay).toHaveClass('buku-modal-fullscreen')
  })

  it('does NOT add buku-modal-fullscreen class when fullScreenMobile is omitted', () => {
    const { container } = renderModal()
    const overlay = container.querySelector('.buku-modal-overlay') as HTMLElement
    expect(overlay).not.toHaveClass('buku-modal-fullscreen')
  })

  it('does NOT add buku-modal-fullscreen class when fullScreenMobile=false', () => {
    const { container } = renderModal({ fullScreenMobile: false })
    const overlay = container.querySelector('.buku-modal-overlay') as HTMLElement
    expect(overlay).not.toHaveClass('buku-modal-fullscreen')
  })
})
