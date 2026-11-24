import { describe, it, expect } from 'vitest'
import { render } from '@testing-library/react'
import Skeleton from '@/components/ui/Skeleton'

// ---------------------------------------------------------------------------
// Background — flat --sunken, no shimmer, no gradient
// ---------------------------------------------------------------------------

describe('Skeleton — background', () => {
  it('uses --sunken background', () => {
    render(<Skeleton />)
    const block = document.querySelector('.skeleton')!
    expect(block).toHaveStyle({ backgroundColor: 'var(--sunken)' })
  })

  it('has no background-image (no shimmer, no gradient)', () => {
    render(<Skeleton />)
    const block = document.querySelector('.skeleton')!
    expect(block.style.backgroundImage).toBe('')
  })

  it('has no background-image for rect shape', () => {
    render(<Skeleton shape="rect" />)
    const block = document.querySelector('.skeleton')!
    expect(block.style.backgroundImage).toBe('')
  })

  it('has no background-image for circle shape', () => {
    render(<Skeleton shape="circle" />)
    const block = document.querySelector('.skeleton')!
    expect(block.style.backgroundImage).toBe('')
  })
})

// ---------------------------------------------------------------------------
// Shapes — text / rect / circle
// ---------------------------------------------------------------------------

describe('Skeleton — shapes', () => {
  it('text shape defaults to text-base height and xs radius', () => {
    render(<Skeleton shape="text" />)
    const block = document.querySelector('.skeleton')!
    expect(block).toHaveStyle({
      height: 'var(--text-base)',
      borderRadius: 'var(--radius-xs)',
    })
  })

  it('text shape defaults to 100% width', () => {
    render(<Skeleton shape="text" />)
    const block = document.querySelector('.skeleton')!
    expect(block).toHaveStyle({ width: '100%' })
  })

  it('rect shape defaults to md radius', () => {
    render(<Skeleton shape="rect" />)
    const block = document.querySelector('.skeleton')!
    expect(block).toHaveStyle({ borderRadius: 'var(--radius-md)' })
  })

  it('rect shape defaults to 100% width', () => {
    render(<Skeleton shape="rect" />)
    const block = document.querySelector('.skeleton')!
    expect(block).toHaveStyle({ width: '100%' })
  })

  it('circle shape uses round radius', () => {
    render(<Skeleton shape="circle" />)
    const block = document.querySelector('.skeleton')!
    expect(block).toHaveStyle({ borderRadius: 'var(--radius-round)' })
  })

  it('circle shape has equal default width and height', () => {
    render(<Skeleton shape="circle" />)
    const block = document.querySelector('.skeleton')!
    expect(block).toHaveStyle({
      width: 'var(--space-7)',
      height: 'var(--space-7)',
    })
  })

  it('defaults to text shape when no shape given', () => {
    render(<Skeleton />)
    const block = document.querySelector('.skeleton')!
    expect(block).toHaveStyle({
      height: 'var(--text-base)',
      borderRadius: 'var(--radius-xs)',
    })
  })
})

// ---------------------------------------------------------------------------
// Multiple text lines
// ---------------------------------------------------------------------------

describe('Skeleton — multiple lines', () => {
  it('renders a single block when lines is 1', () => {
    render(<Skeleton shape="text" lines={1} />)
    expect(document.querySelectorAll('.skeleton')).toHaveLength(1)
  })

  it('renders three blocks when lines is 3', () => {
    render(<Skeleton shape="text" lines={3} />)
    expect(document.querySelectorAll('.skeleton')).toHaveLength(3)
  })

  it('wraps lines in a flex column container with gap', () => {
    render(<Skeleton shape="text" lines={3} />)
    const container = document.querySelector('.skeleton')!.parentElement!
    expect(container).toHaveStyle({
      display: 'flex',
      flexDirection: 'column',
      gap: 'var(--space-2)',
    })
  })

  it('each line block has sunken background', () => {
    render(<Skeleton shape="text" lines={2} />)
    const blocks = document.querySelectorAll('.skeleton')
    blocks.forEach((block) => {
      expect(block).toHaveStyle({ backgroundColor: 'var(--sunken)' })
    })
  })

  it('ignores lines for rect shape', () => {
    render(<Skeleton shape="rect" lines={5} />)
    expect(document.querySelectorAll('.skeleton')).toHaveLength(1)
  })

  it('ignores lines for circle shape', () => {
    render(<Skeleton shape="circle" lines={5} />)
    expect(document.querySelectorAll('.skeleton')).toHaveLength(1)
  })
})

// ---------------------------------------------------------------------------
// Custom radius
// ---------------------------------------------------------------------------

describe('Skeleton — custom radius', () => {
  it('overrides default radius with prop', () => {
    render(<Skeleton shape="rect" radius="var(--radius-lg)" />)
    const block = document.querySelector('.skeleton')!
    expect(block).toHaveStyle({ borderRadius: 'var(--radius-lg)' })
  })

  it('overrides text shape radius with prop', () => {
    render(<Skeleton shape="text" radius="var(--radius-sm)" />)
    const block = document.querySelector('.skeleton')!
    expect(block).toHaveStyle({ borderRadius: 'var(--radius-sm)' })
  })

  it('overrides circle shape radius with prop', () => {
    render(<Skeleton shape="circle" radius="var(--radius-xs)" />)
    const block = document.querySelector('.skeleton')!
    expect(block).toHaveStyle({ borderRadius: 'var(--radius-xs)' })
  })
})

// ---------------------------------------------------------------------------
// Width / height — numeric and string
// ---------------------------------------------------------------------------

describe('Skeleton — width and height', () => {
  it('accepts numeric width as pixels', () => {
    render(<Skeleton shape="rect" width={200} />)
    const block = document.querySelector('.skeleton')!
    expect(block).toHaveStyle({ width: '200px' })
  })

  it('accepts numeric height as pixels', () => {
    render(<Skeleton shape="rect" height={100} />)
    const block = document.querySelector('.skeleton')!
    expect(block).toHaveStyle({ height: '100px' })
  })

  it('accepts string width as-is', () => {
    render(<Skeleton shape="rect" width="50%" />)
    const block = document.querySelector('.skeleton')!
    expect(block).toHaveStyle({ width: '50%' })
  })

  it('accepts string height as-is', () => {
    render(<Skeleton shape="rect" height="auto" />)
    const block = document.querySelector('.skeleton')!
    expect(block).toHaveStyle({ height: 'auto' })
  })
})

// ---------------------------------------------------------------------------
// className passthrough
// ---------------------------------------------------------------------------

describe('Skeleton — className passthrough', () => {
  it('merges className on single block', () => {
    render(<Skeleton className="my-skeleton" />)
    const block = document.querySelector('.skeleton')!
    expect(block).toHaveClass('my-skeleton')
    expect(block).toHaveClass('skeleton')
  })

  it('merges className on container for multiple lines', () => {
    render(<Skeleton shape="text" lines={3} className="my-skeleton" />)
    const container = document.querySelector('.my-skeleton')!
    expect(container.querySelectorAll('.skeleton')).toHaveLength(3)
  })
})

// ---------------------------------------------------------------------------
// Accessibility
// ---------------------------------------------------------------------------

describe('Skeleton — accessibility', () => {
  it('marks single block as aria-hidden', () => {
    render(<Skeleton />)
    const block = document.querySelector('.skeleton')!
    expect(block).toHaveAttribute('aria-hidden', 'true')
  })

  it('marks each line block as aria-hidden', () => {
    render(<Skeleton shape="text" lines={3} />)
    const blocks = document.querySelectorAll('.skeleton')
    blocks.forEach((block) => {
      expect(block).toHaveAttribute('aria-hidden', 'true')
    })
  })
})
