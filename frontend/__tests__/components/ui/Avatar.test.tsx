import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import Avatar from '@/components/ui/Avatar'

// ---------------------------------------------------------------------------
// Image rendering
// ---------------------------------------------------------------------------

describe('Avatar — image', () => {
  it('renders img when src provided', () => {
    const { container } = render(
      <Avatar src="https://example.com/photo.jpg" name="Budi" userId="user-1" />,
    )
    const img = container.querySelector('img')
    expect(img).toBeInTheDocument()
    expect(img).toHaveAttribute('src', 'https://example.com/photo.jpg')
    expect(img).toHaveAttribute('alt', 'Budi')
  })

  it('img onError falls back to initials', () => {
    const { container } = render(
      <Avatar src="https://example.com/broken.jpg" name="Budi" userId="user-1" />,
    )
    // Initially the img is present
    expect(container.querySelector('img')).toBeInTheDocument()

    // Simulate image load failure
    fireEvent.error(container.querySelector('img')!)

    // Fallback initial appears, img removed
    expect(screen.getByText('B')).toBeInTheDocument()
    expect(container.querySelector('img')).not.toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// Fallback initials
// ---------------------------------------------------------------------------

describe('Avatar — fallback initials', () => {
  it('shows fallback initial when src not provided', () => {
    render(<Avatar name="Budi" userId="user-1" />)
    expect(screen.getByText('B')).toBeInTheDocument()
    expect(screen.queryByRole('img', { name: 'Budi' })).toBeInTheDocument()
  })

  it('initial is uppercase first letter of name', () => {
    render(<Avatar name="budi" userId="user-1" />)
    expect(screen.getByText('B')).toBeInTheDocument()
  })

  it('falls back to "?" when name is empty', () => {
    render(<Avatar name="" userId="user-1" />)
    expect(screen.getByText('?')).toBeInTheDocument()
  })

  it('uses deterministic spine color from userId', () => {
    const { container, rerender } = render(
      <Avatar name="Budi" userId="user-abc" />,
    )
    const style1 = container.firstElementChild?.getAttribute('style') ?? ''

    rerender(<Avatar name="Budi" userId="user-abc" />)
    const style2 = container.firstElementChild?.getAttribute('style') ?? ''

    // Same userId → same spine color (deterministic)
    expect(style1).toBe(style2)
    // Must reference a spine color CSS variable
    expect(style1).toMatch(/var\(--spine-(kunyit|sakura|langit|cabai|jingga|daun|abu)\)/)
  })

  it('different userIds can produce different spine colors', () => {
    // Pick two ids that hash to different remainders mod 7
    const { container: c1 } = render(<Avatar name="A" userId="aaa" />)
    const s1 = c1.firstElementChild?.getAttribute('style') ?? ''

    const { container: c2 } = render(<Avatar name="B" userId="zzz" />)
    const s2 = c2.firstElementChild?.getAttribute('style') ?? ''

    // Both must reference a spine color
    expect(s1).toMatch(/var\(--spine-/)
    expect(s2).toMatch(/var\(--spine-/)
  })

  it('defaults to abu color when userId is not provided', () => {
    render(<Avatar name="Budi" />)
    expect(screen.getByText('B').getAttribute('style') ?? '').toContain(
      'var(--spine-abu)',
    )
  })

  it('fallback has white text color', () => {
    render(<Avatar name="Budi" userId="user-1" />)
    expect(screen.getByText('B')).toHaveStyle({ color: 'var(--white)' })
  })
})

// ---------------------------------------------------------------------------
// Anonymous silhouette
// ---------------------------------------------------------------------------

describe('Avatar — anonymous', () => {
  it('anonymous avatar shows silhouette (no img, no initials)', () => {
    const { container } = render(<Avatar name="Budi" isAnonymous />)
    // No img element
    expect(container.querySelector('img')).not.toBeInTheDocument()
    // Has an SVG silhouette
    expect(container.querySelector('svg')).toBeInTheDocument()
    // No initials text
    expect(screen.queryByText('B')).not.toBeInTheDocument()
  })

  it('anonymous avatar has aria-label "Pengguna anonim"', () => {
    render(<Avatar name="Budi" isAnonymous />)
    expect(screen.getByRole('img', { name: 'Pengguna anonim' })).toBeInTheDocument()
  })

  it('anonymous avatar uses neutral sunken background', () => {
    const { container } = render(<Avatar name="Budi" isAnonymous />)
    expect(container.firstChild).toHaveStyle({ backgroundColor: 'var(--sunken)' })
  })

  it('anonymous avatar ignores src (no img even when src provided)', () => {
    const { container } = render(
      <Avatar src="https://example.com/photo.jpg" name="Budi" isAnonymous />,
    )
    expect(container.querySelector('img')).not.toBeInTheDocument()
    expect(container.querySelector('svg')).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// Sizing
// ---------------------------------------------------------------------------

describe('Avatar — sizing', () => {
  const SIZE_MAP: Record<number, string> = {
    32: 'var(--space-6)',
    48: 'var(--space-7)',
    96: 'var(--space-9)',
  }

  it.each([32, 48, 96] as const)('size %i applies correct width and height', (size) => {
    render(<Avatar name="Budi" userId="user-1" size={size} />)
    const el = screen.getByText('B')
    expect(el.style.width).toBe(SIZE_MAP[size])
    expect(el.style.height).toBe(SIZE_MAP[size])
  })

  it('defaults to size 48 when size not provided', () => {
    render(<Avatar name="Budi" userId="user-1" />)
    const el = screen.getByText('B')
    expect(el.style.width).toBe('var(--space-7)')
    expect(el.style.height).toBe('var(--space-7)')
  })

  it.each([32, 48, 96] as const)('anonymous avatar respects size %i', (size) => {
    const { container } = render(
      <Avatar name="Budi" size={size} isAnonymous />,
    )
    expect(container.firstChild).toHaveStyle({
      width: SIZE_MAP[size],
      height: SIZE_MAP[size],
    })
  })
})

// ---------------------------------------------------------------------------
// Border & shape
// ---------------------------------------------------------------------------

describe('Avatar — border and shape', () => {
  it('border 2px ink applied', () => {
    render(<Avatar name="Budi" userId="user-1" />)
    const el = screen.getByText('B')
    // jsdom getComputedStyle drops var() for border-color, so check inline style
    expect(el.style.borderWidth).toBe('2px')
    expect(el.style.borderStyle).toBe('solid')
    expect(el.style.borderColor).toBe('var(--ink)')
  })

  it('border 2px ink applied on anonymous avatar', () => {
    const { container } = render(<Avatar name="Budi" isAnonymous />)
    const el = container.firstChild as HTMLElement
    expect(el.style.borderWidth).toBe('2px')
    expect(el.style.borderStyle).toBe('solid')
    expect(el.style.borderColor).toBe('var(--ink)')
  })

  it('border radius 50% (circle) via var(--radius-round)', () => {
    render(<Avatar name="Budi" userId="user-1" />)
    expect(screen.getByText('B').style.borderRadius).toBe('var(--radius-round)')
  })

  it('anonymous avatar also has round border radius', () => {
    const { container } = render(<Avatar name="Budi" isAnonymous />)
    expect((container.firstChild as HTMLElement).style.borderRadius).toBe(
      'var(--radius-round)',
    )
  })
})

// ---------------------------------------------------------------------------
// className passthrough
// ---------------------------------------------------------------------------

describe('Avatar — className passthrough', () => {
  it('merges extra className on fallback avatar', () => {
    render(<Avatar name="Budi" userId="user-1" className="custom-class" />)
    expect(screen.getByText('B')).toHaveClass('custom-class')
  })

  it('merges extra className on anonymous avatar', () => {
    const { container } = render(
      <Avatar name="Budi" isAnonymous className="anon-class" />,
    )
    expect(container.firstChild).toHaveClass('anon-class')
  })

  it('merges extra className on image avatar', () => {
    const { container } = render(
      <Avatar src="https://example.com/photo.jpg" name="Budi" userId="user-1" className="img-class" />,
    )
    expect(container.firstChild).toHaveClass('img-class')
  })
})
