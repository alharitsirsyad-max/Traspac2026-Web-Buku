import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import MascotSlot from '@/components/ui/MascotSlot'
import type { MascotSlotName } from '@/components/ui/MascotSlot'

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const ALL_SLOTS: MascotSlotName[] = [
  'mascot-logo',
  'mascot-empty',
  'mascot-blocked',
  'mascot-404',
  'mascot-success',
  'mascot-login',
]

/** Expected desktop sizes (inline styles) — all from CSS variables. */
const EXPECTED_SIZES: Record<MascotSlotName, { width: string; height: string }> = {
  'mascot-logo': { width: 'calc(var(--space-2) * 5)', height: 'calc(var(--space-2) * 5)' },
  'mascot-empty': { width: 'calc(var(--space-6) * 5)', height: 'calc(var(--space-6) * 5)' },
  'mascot-blocked': { width: 'calc(var(--space-6) * 5)', height: 'calc(var(--space-6) * 5)' },
  'mascot-404': { width: 'calc(var(--space-2) * 25)', height: 'calc(var(--space-2) * 25)' },
  'mascot-success': { width: 'var(--space-9)', height: 'var(--space-9)' },
  'mascot-login': { width: 'calc(var(--space-7) * 5)', height: 'calc(var(--space-7) * 5)' },
}

const EXPECTED_ALT: Record<MascotSlotName, string> = {
  'mascot-logo': 'Logo Buku',
  'mascot-empty': 'Belum ada cerita',
  'mascot-blocked': 'Akun diblokir',
  'mascot-404': 'Halaman tidak ditemukan',
  'mascot-success': 'Berhasil',
  'mascot-login': 'Maskot login',
}

// ---------------------------------------------------------------------------
// Renders without error for each slot name
// ---------------------------------------------------------------------------

describe('MascotSlot — renders without error', () => {
  it.each(ALL_SLOTS)('renders %s without throwing', (name) => {
    const { container } = render(<MascotSlot name={name} />)
    expect(container.firstElementChild).toBeInTheDocument()
  })

  it('renders an img element initially (attempting SVG)', () => {
    const { container } = render(<MascotSlot name="mascot-blocked" />)
    const img = container.querySelector('img')
    expect(img).toBeInTheDocument()
    expect(img).toHaveAttribute('src', '/mascot/mascot-blocked.svg')
  })
})

// ---------------------------------------------------------------------------
// Fallback when image doesn't exist (SVG → PNG → fallback cascade)
// ---------------------------------------------------------------------------

describe('MascotSlot — fallback on missing image', () => {
  it('tries SVG first, then PNG, then falls back to Book icon', () => {
    const { container } = render(<MascotSlot name="mascot-blocked" />)

    // Step 1: SVG img is present
    let img = container.querySelector('img')
    expect(img).toHaveAttribute('src', '/mascot/mascot-blocked.svg')

    // Step 2: SVG fails → switch to PNG
    fireEvent.error(img!)
    img = container.querySelector('img')
    expect(img).toBeInTheDocument()
    expect(img).toHaveAttribute('src', '/mascot/mascot-blocked.png')

    // Step 3: PNG fails → fallback (no img, Book icon svg present)
    fireEvent.error(img!)
    expect(container.querySelector('img')).not.toBeInTheDocument()
    expect(container.querySelector('svg')).toBeInTheDocument()
  })

  it('fallback shows a Book icon (lucide-react svg)', () => {
    const { container } = render(<MascotSlot name="mascot-404" />)

    // Trigger both image errors
    fireEvent.error(container.querySelector('img')!)
    fireEvent.error(container.querySelector('img')!)

    // Book icon is rendered as an svg element
    const svg = container.querySelector('svg')
    expect(svg).toBeInTheDocument()
  })

  it('mascot-empty fallback shows Book icon + text', () => {
    const { container } = render(<MascotSlot name="mascot-empty" />)

    fireEvent.error(container.querySelector('img')!)
    fireEvent.error(container.querySelector('img')!)

    expect(container.querySelector('svg')).toBeInTheDocument()
    expect(screen.getByText('Belum ada cerita')).toBeInTheDocument()
  })

  it('does not throw when both SVG and PNG are missing', () => {
    // This should not throw — just render fallback
    expect(() => {
      const { container } = render(<MascotSlot name="mascot-success" />)
      fireEvent.error(container.querySelector('img')!)
      fireEvent.error(container.querySelector('img')!)
    }).not.toThrow()
  })

  it('img has correct alt text', () => {
    const { container } = render(<MascotSlot name="mascot-404" />)
    const img = container.querySelector('img')
    expect(img).toHaveAttribute('alt', 'Halaman tidak ditemukan')
  })
})

// ---------------------------------------------------------------------------
// Fallback accessibility
// ---------------------------------------------------------------------------

describe('MascotSlot — fallback accessibility', () => {
  it('Book icon in fallback has aria-hidden="true"', () => {
    const { container } = render(<MascotSlot name="mascot-blocked" />)

    fireEvent.error(container.querySelector('img')!)
    fireEvent.error(container.querySelector('img')!)

    const svg = container.querySelector('svg')
    expect(svg).toHaveAttribute('aria-hidden', 'true')
  })

  it('fallback container for non-text slots has role="img" and aria-label', () => {
    const { container } = render(<MascotSlot name="mascot-blocked" />)

    fireEvent.error(container.querySelector('img')!)
    fireEvent.error(container.querySelector('img')!)

    const fallbackEl = container.firstElementChild as HTMLElement
    expect(fallbackEl).toHaveAttribute('role', 'img')
    expect(fallbackEl).toHaveAttribute('aria-label', 'Akun diblokir')
  })

  it('mascot-empty fallback text is accessible (no role=img on container)', () => {
    const { container } = render(<MascotSlot name="mascot-empty" />)

    fireEvent.error(container.querySelector('img')!)
    fireEvent.error(container.querySelector('img')!)

    const fallbackEl = container.firstElementChild as HTMLElement
    // The text span is the accessible content, not role=img
    expect(fallbackEl).not.toHaveAttribute('role', 'img')
    expect(screen.getByText('Belum ada cerita')).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// Each slot name applies correct size
// ---------------------------------------------------------------------------

describe('MascotSlot — sizing', () => {
  it.each(ALL_SLOTS)('applies correct width and height for %s', (name) => {
    const { container } = render(<MascotSlot name={name} />)
    const slot = container.firstElementChild as HTMLElement
    const expected = EXPECTED_SIZES[name]
    expect(slot.style.width).toBe(expected.width)
    expect(slot.style.height).toBe(expected.height)
  })

  it('all sizes use CSS variables (no raw px)', () => {
    for (const name of ALL_SLOTS) {
      const { container } = render(<MascotSlot name={name} />)
      const slot = container.firstElementChild as HTMLElement
      expect(slot.style.width).toMatch(/var\(--/)
      expect(slot.style.height).toMatch(/var\(--/)
    }
  })
})

// ---------------------------------------------------------------------------
// className passthrough
// ---------------------------------------------------------------------------

describe('MascotSlot — className passthrough', () => {
  it('merges extra className on image slot', () => {
    const { container } = render(
      <MascotSlot name="mascot-blocked" className="custom-class" />,
    )
    expect(container.firstElementChild).toHaveClass('custom-class')
  })

  it('merges extra className on fallback slot', () => {
    const { container } = render(
      <MascotSlot name="mascot-success" className="fb-class" />,
    )
    fireEvent.error(container.querySelector('img')!)
    fireEvent.error(container.querySelector('img')!)
    expect(container.firstElementChild).toHaveClass('fb-class')
  })
})

// ---------------------------------------------------------------------------
// Responsive classes
// ---------------------------------------------------------------------------

describe('MascotSlot — responsive classes', () => {
  it('mascot-logo has mascot-hidden-mobile class', () => {
    const { container } = render(<MascotSlot name="mascot-logo" />)
    expect(container.firstElementChild).toHaveClass('mascot-hidden-mobile')
  })

  it('mascot-login has mascot-hidden-mobile class', () => {
    const { container } = render(<MascotSlot name="mascot-login" />)
    expect(container.firstElementChild).toHaveClass('mascot-hidden-mobile')
  })

  it('mascot-empty has mascot-mobile-120 class', () => {
    const { container } = render(<MascotSlot name="mascot-empty" />)
    expect(container.firstElementChild).toHaveClass('mascot-mobile-120')
  })

  it('non-hidden slots do not have mascot-hidden-mobile class', () => {
    const { container } = render(<MascotSlot name="mascot-blocked" />)
    expect(container.firstElementChild).not.toHaveClass('mascot-hidden-mobile')
  })

  it('non-responsive slots do not have mascot-mobile-120 class', () => {
    const { container } = render(<MascotSlot name="mascot-404" />)
    expect(container.firstElementChild).not.toHaveClass('mascot-mobile-120')
  })

  it('responsive classes persist on fallback', () => {
    const { container } = render(<MascotSlot name="mascot-login" />)
    fireEvent.error(container.querySelector('img')!)
    fireEvent.error(container.querySelector('img')!)
    expect(container.firstElementChild).toHaveClass('mascot-hidden-mobile')
  })
})
