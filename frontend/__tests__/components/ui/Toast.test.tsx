import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, act } from '@testing-library/react'
import Toast from '@/components/ui/Toast'
import ToastProvider, { useToast } from '@/components/ui/ToastProvider'
import type { ToastVariant } from '@/components/ui/Toast'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function renderToast(overrides: Partial<Parameters<typeof Toast>[0]> = {}) {
  const onClose = vi.fn()
  const props: Parameters<typeof Toast>[0] = {
    message: 'Pesan contoh',
    variant: 'info',
    onClose,
    ...overrides,
  }
  const utils = render(<Toast {...props} />)
  return { ...utils, onClose }
}

/** A consumer component that exposes the toast() function via a ref callback. */
function ToastConsumer({
  onToast,
}: {
  onToast: (toast: (message: string, variant?: ToastVariant) => void) => void
}) {
  const { toast } = useToast()
  onToast(toast)
  return <div data-testid="consumer">Consumer</div>
}

// ---------------------------------------------------------------------------
// Toast — rendering
// ---------------------------------------------------------------------------

describe('Toast — rendering', () => {
  it('renders the message text', () => {
    renderToast({ message: 'Halo dunia' })
    expect(screen.getByText('Halo dunia')).toBeInTheDocument()
  })

  it('has role="status"', () => {
    renderToast()
    expect(screen.getByRole('status')).toBeInTheDocument()
  })

  it('renders a close button with accessible label', () => {
    renderToast()
    expect(screen.getByLabelText('Tutup')).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// Toast — close interaction
// ---------------------------------------------------------------------------

describe('Toast — close interaction', () => {
  it('close button calls onClose', () => {
    const { onClose } = renderToast()
    fireEvent.click(screen.getByLabelText('Tutup'))
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})

// ---------------------------------------------------------------------------
// Toast — auto-dismiss (fake timers)
// ---------------------------------------------------------------------------

describe('Toast — auto-dismiss', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('auto-dismisses after 4 seconds', () => {
    const { onClose } = renderToast()
    expect(onClose).not.toHaveBeenCalled()

    act(() => {
      vi.advanceTimersByTime(4000)
    })
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('does not dismiss before 4 seconds', () => {
    const { onClose } = renderToast()
    act(() => {
      vi.advanceTimersByTime(3999)
    })
    expect(onClose).not.toHaveBeenCalled()
  })

  it('cleans up timer on unmount', () => {
    const { onClose, unmount } = renderToast()
    unmount()
    act(() => {
      vi.advanceTimersByTime(4000)
    })
    expect(onClose).not.toHaveBeenCalled()
  })
})

// ---------------------------------------------------------------------------
// Toast — variants render correct icon + background
// ---------------------------------------------------------------------------

describe('Toast — variants', () => {
  const variants: ToastVariant[] = ['info', 'success', 'error', 'warning']

  const EXPECTED_TINT: Record<ToastVariant, string> = {
    info: 'var(--link-tint)',
    success: 'var(--success-tint)',
    error: 'var(--danger-tint)',
    warning: 'var(--warning-tint)',
  }

  const EXPECTED_COLOR: Record<ToastVariant, string> = {
    info: 'var(--link)',
    success: 'var(--success)',
    error: 'var(--danger)',
    warning: 'var(--warning)',
  }

  for (const variant of variants) {
    it(`${variant} renders correct background tint`, () => {
      renderToast({ variant })
      const status = screen.getByRole('status')
      expect(status.style.backgroundColor).toBe(EXPECTED_TINT[variant])
    })

    it(`${variant} renders correct icon accent color`, () => {
      renderToast({ variant })
      const status = screen.getByRole('status')
      // The icon is the first child element inside the toast
      const icon = status.querySelector('svg')
      expect(icon).not.toBeNull()
      expect(icon?.style.color).toBe(EXPECTED_COLOR[variant])
    })
  }
})

// ---------------------------------------------------------------------------
// Toast — styling uses CSS variables
// ---------------------------------------------------------------------------

describe('Toast — styling', () => {
  it('has border 2px ink', () => {
    renderToast()
    const status = screen.getByRole('status')
    expect(status.style.borderWidth).toBe('2px')
    expect(status.style.borderStyle).toBe('solid')
    expect(status.style.borderColor).toBe('var(--ink)')
  })

  it('has radius sm', () => {
    renderToast()
    expect(screen.getByRole('status').style.borderRadius).toBe('var(--radius-sm)')
  })

  it('has shadow sm', () => {
    renderToast()
    expect(screen.getByRole('status').style.boxShadow).toBe('var(--shadow-sm)')
  })
})

// ---------------------------------------------------------------------------
// ToastProvider — rendering & context
// ---------------------------------------------------------------------------

describe('ToastProvider — rendering', () => {
  it('renders children', () => {
    render(
      <ToastProvider>
        <div data-testid="child">Hello</div>
      </ToastProvider>,
    )
    expect(screen.getByTestId('child')).toBeInTheDocument()
  })

  it('renders toast container', () => {
    render(
      <ToastProvider>
        <div data-testid="child" />
      </ToastProvider>,
    )
    expect(document.querySelector('.buku-toast-container')).not.toBeNull()
  })
})

// ---------------------------------------------------------------------------
// ToastProvider — useToast().toast() adds toasts
// ---------------------------------------------------------------------------

describe('ToastProvider — toast() function', () => {
  it('toast() adds a toast to the container', () => {
    let toastFn: ((m: string, v?: ToastVariant) => void) | null = null
    render(
      <ToastProvider>
        <ToastConsumer onToast={(t) => (toastFn = t)} />
      </ToastProvider>,
    )

    act(() => {
      toastFn?.('Toast pertama')
    })

    expect(screen.getByText('Toast pertama')).toBeInTheDocument()
    expect(screen.getByRole('status')).toBeInTheDocument()
  })

  it('toast() uses default variant info when none specified', () => {
    let toastFn: ((m: string, v?: ToastVariant) => void) | null = null
    render(
      <ToastProvider>
        <ToastConsumer onToast={(t) => (toastFn = t)} />
      </ToastProvider>,
    )

    act(() => {
      toastFn?.('Default')
    })

    expect(screen.getByRole('status').style.backgroundColor).toBe('var(--link-tint)')
  })

  it('toast() accepts a custom variant', () => {
    let toastFn: ((m: string, v?: ToastVariant) => void) | null = null
    render(
      <ToastProvider>
        <ToastConsumer onToast={(t) => (toastFn = t)} />
      </ToastProvider>,
    )

    act(() => {
      toastFn?.('Gagal', 'error')
    })

    expect(screen.getByRole('status').style.backgroundColor).toBe('var(--danger-tint)')
  })
})

// ---------------------------------------------------------------------------
// ToastProvider — multiple toasts
// ---------------------------------------------------------------------------

describe('ToastProvider — multiple toasts', () => {
  it('renders multiple toasts simultaneously', () => {
    let toastFn: ((m: string, v?: ToastVariant) => void) | null = null
    render(
      <ToastProvider>
        <ToastConsumer onToast={(t) => (toastFn = t)} />
      </ToastProvider>,
    )

    act(() => {
      toastFn?.('Toast 1', 'info')
      toastFn?.('Toast 2', 'success')
      toastFn?.('Toast 3', 'error')
    })

    const statuses = screen.getAllByRole('status')
    expect(statuses).toHaveLength(3)
    expect(screen.getByText('Toast 1')).toBeInTheDocument()
    expect(screen.getByText('Toast 2')).toBeInTheDocument()
    expect(screen.getByText('Toast 3')).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// ToastProvider — closing removes toasts
// ---------------------------------------------------------------------------

describe('ToastProvider — closing removes toast', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('close button removes the toast from the container', () => {
    let toastFn: ((m: string, v?: ToastVariant) => void) | null = null
    render(
      <ToastProvider>
        <ToastConsumer onToast={(t) => (toastFn = t)} />
      </ToastProvider>,
    )

    act(() => {
      toastFn?.('Toast bisa ditutup')
    })
    expect(screen.getByText('Toast bisa ditutup')).toBeInTheDocument()

    act(() => {
      fireEvent.click(screen.getByLabelText('Tutup'))
    })
    expect(screen.queryByText('Toast bisa ditutup')).not.toBeInTheDocument()
  })

  it('auto-dismiss after 4s removes the toast', () => {
    let toastFn: ((m: string, v?: ToastVariant) => void) | null = null
    render(
      <ToastProvider>
        <ToastConsumer onToast={(t) => (toastFn = t)} />
      </ToastProvider>,
    )

    act(() => {
      toastFn?.('Auto-dismiss')
    })
    expect(screen.getByText('Auto-dismiss')).toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(4000)
    })
    expect(screen.queryByText('Auto-dismiss')).not.toBeInTheDocument()
  })

  it('closing one toast does not affect others', () => {
    let toastFn: ((m: string, v?: ToastVariant) => void) | null = null
    render(
      <ToastProvider>
        <ToastConsumer onToast={(t) => (toastFn = t)} />
      </ToastProvider>,
    )

    act(() => {
      toastFn?.('Pertama')
      toastFn?.('Kedua')
    })
    expect(screen.getAllByRole('status')).toHaveLength(2)

    // Close the first toast via its close button
    const firstStatus = screen.getAllByRole('status')[0]
    act(() => {
      fireEvent.click(firstStatus.querySelector('button[aria-label="Tutup"]')!)
    })

    expect(screen.queryByText('Pertama')).not.toBeInTheDocument()
    expect(screen.getByText('Kedua')).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// useToast — outside provider throws
// ---------------------------------------------------------------------------

describe('useToast — outside provider', () => {
  it('throws when used outside ToastProvider', () => {
    // Suppress the expected error output from React
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => render(<ToastConsumer onToast={() => {}} />)).toThrow()
    spy.mockRestore()
  })
})
