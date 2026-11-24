import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import Banner from '@/components/ui/Banner'
import type { BannerVariant } from '@/components/ui/Banner'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function renderBanner(overrides: Partial<Parameters<typeof Banner>[0]> = {}) {
  const props: Parameters<typeof Banner>[0] = {
    variant: 'info',
    children: 'Pesan banner',
    ...overrides,
  }
  return render(<Banner {...props} />)
}

// ---------------------------------------------------------------------------
// Banner — rendering
// ---------------------------------------------------------------------------

describe('Banner — rendering', () => {
  it('renders children text', () => {
    renderBanner({ children: 'Halo dunia' })
    expect(screen.getByText('Halo dunia')).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// Banner — variants render correct icon + background tint
// ---------------------------------------------------------------------------

describe('Banner — variants', () => {
  const variants: BannerVariant[] = ['info', 'success', 'error', 'warning']

  const EXPECTED_TINT: Record<BannerVariant, string> = {
    info: 'var(--link-tint)',
    success: 'var(--success-tint)',
    error: 'var(--danger-tint)',
    warning: 'var(--warning-tint)',
  }

  const EXPECTED_COLOR: Record<BannerVariant, string> = {
    info: 'var(--link)',
    success: 'var(--success)',
    error: 'var(--danger)',
    warning: 'var(--warning)',
  }

  for (const variant of variants) {
    it(`${variant} renders correct background tint`, () => {
      renderBanner({ variant })
      const banner = screen.getByText('Pesan banner').parentElement
      expect(banner).not.toBeNull()
      expect(banner!.style.backgroundColor).toBe(EXPECTED_TINT[variant])
    })

    it(`${variant} renders correct icon accent color`, () => {
      renderBanner({ variant })
      const banner = screen.getByText('Pesan banner').parentElement
      expect(banner).not.toBeNull()
      const icon = banner!.querySelector('svg')
      expect(icon).not.toBeNull()
      expect(icon!.style.color).toBe(EXPECTED_COLOR[variant])
    })
  }
})

// ---------------------------------------------------------------------------
// Banner — action button
// ---------------------------------------------------------------------------

describe('Banner — action button', () => {
  it('renders action when provided', () => {
    renderBanner({
      action: <button type="button">Coba lagi</button>,
    })
    expect(screen.getByText('Coba lagi')).toBeInTheDocument()
  })

  it('does not render action when not provided', () => {
    renderBanner()
    // Only the variant icon svg should be present, no extra action content
    const banner = screen.getByText('Pesan banner').parentElement
    expect(banner).not.toBeNull()
    expect(screen.queryByText('Coba lagi')).not.toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// Banner — close button
// ---------------------------------------------------------------------------

describe('Banner — close button', () => {
  it('renders close button when onClose provided', () => {
    renderBanner({ onClose: vi.fn() })
    expect(screen.getByLabelText('Tutup')).toBeInTheDocument()
  })

  it('close button calls onClose', () => {
    const onClose = vi.fn()
    renderBanner({ onClose })
    fireEvent.click(screen.getByLabelText('Tutup'))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('does not render close button when onClose not provided', () => {
    renderBanner()
    expect(screen.queryByLabelText('Tutup')).not.toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// Banner — styling uses CSS variables
// ---------------------------------------------------------------------------

describe('Banner — styling', () => {
  it('has border 2px ink', () => {
    renderBanner()
    const banner = screen.getByText('Pesan banner').parentElement
    expect(banner).not.toBeNull()
    expect(banner!.style.borderWidth).toBe('2px')
    expect(banner!.style.borderStyle).toBe('solid')
    expect(banner!.style.borderColor).toBe('var(--ink)')
  })

  it('has radius sm', () => {
    renderBanner()
    const banner = screen.getByText('Pesan banner').parentElement
    expect(banner).not.toBeNull()
    expect(banner!.style.borderRadius).toBe('var(--radius-sm)')
  })

  it('is full width', () => {
    renderBanner()
    const banner = screen.getByText('Pesan banner').parentElement
    expect(banner).not.toBeNull()
    expect(banner!.style.width).toBe('100%')
  })
})

// ---------------------------------------------------------------------------
// Banner — className passthrough
// ---------------------------------------------------------------------------

describe('Banner — className passthrough', () => {
  it('applies custom className to root element', () => {
    renderBanner({ className: 'custom-banner-class' })
    const banner = screen.getByText('Pesan banner').parentElement
    expect(banner).not.toBeNull()
    expect(banner!.className).toContain('custom-banner-class')
  })
})
