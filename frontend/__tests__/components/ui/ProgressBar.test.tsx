import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import ProgressBar from '@/components/ui/ProgressBar'

// ---------------------------------------------------------------------------
// Accessibility — role and aria attributes
// ---------------------------------------------------------------------------

describe('ProgressBar — accessibility', () => {
  it('renders with role="progressbar"', () => {
    render(<ProgressBar value={45} />)
    expect(screen.getByRole('progressbar')).toBeInTheDocument()
  })

  it('sets aria-valuenow to the value', () => {
    render(<ProgressBar value={45} />)
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '45')
  })

  it('sets aria-valuemin to 0', () => {
    render(<ProgressBar value={45} />)
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuemin', '0')
  })

  it('sets aria-valuemax to 100', () => {
    render(<ProgressBar value={45} />)
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuemax', '100')
  })
})

// ---------------------------------------------------------------------------
// Fill width
// ---------------------------------------------------------------------------

describe('ProgressBar — fill width', () => {
  it('fill width matches value percentage', () => {
    render(<ProgressBar value={45} />)
    const fill = screen.getByRole('progressbar').firstElementChild!
    expect(fill).toHaveStyle({ width: '45%' })
  })

  it('fill width is 0% for value 0', () => {
    render(<ProgressBar value={0} />)
    const fill = screen.getByRole('progressbar').firstElementChild!
    expect(fill).toHaveStyle({ width: '0%' })
  })

  it('fill width is 100% for value 100', () => {
    render(<ProgressBar value={100} />)
    const fill = screen.getByRole('progressbar').firstElementChild!
    expect(fill).toHaveStyle({ width: '100%' })
  })
})

// ---------------------------------------------------------------------------
// Percentage text
// ---------------------------------------------------------------------------

describe('ProgressBar — percentage text', () => {
  it('shows percentage text by default', () => {
    render(<ProgressBar value={45} />)
    expect(screen.getByText('45%')).toBeInTheDocument()
  })

  it('does not show percentage when showPercentage=false', () => {
    render(<ProgressBar value={45} showPercentage={false} />)
    expect(screen.queryByText('45%')).not.toBeInTheDocument()
  })

  it('updates percentage text with value', () => {
    render(<ProgressBar value={72} />)
    expect(screen.getByText('72%')).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// Label
// ---------------------------------------------------------------------------

describe('ProgressBar — label', () => {
  it('shows label when provided', () => {
    render(<ProgressBar value={45} label="Mengunggah berkas…" />)
    expect(screen.getByText('Mengunggah berkas…')).toBeInTheDocument()
  })

  it('does not render label row when no label and no percentage', () => {
    render(<ProgressBar value={45} showPercentage={false} />)
    const progressbar = screen.getByRole('progressbar')
    expect(progressbar.previousElementSibling).toBeNull()
  })
})

// ---------------------------------------------------------------------------
// Value clamping
// ---------------------------------------------------------------------------

describe('ProgressBar — value clamping', () => {
  it('clamps negative value to 0', () => {
    render(<ProgressBar value={-10} />)
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0')
    expect(screen.getByText('0%')).toBeInTheDocument()
  })

  it('clamps value over 100 to 100', () => {
    render(<ProgressBar value={150} />)
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100')
    expect(screen.getByText('100%')).toBeInTheDocument()
  })

  it('fill width is clamped to 0% for negative value', () => {
    render(<ProgressBar value={-10} />)
    const fill = screen.getByRole('progressbar').firstElementChild!
    expect(fill).toHaveStyle({ width: '0%' })
  })

  it('fill width is clamped to 100% for value over 100', () => {
    render(<ProgressBar value={150} />)
    const fill = screen.getByRole('progressbar').firstElementChild!
    expect(fill).toHaveStyle({ width: '100%' })
  })
})

// ---------------------------------------------------------------------------
// Track styling — sunken background, ink border, xs radius
// ---------------------------------------------------------------------------

describe('ProgressBar — track styling', () => {
  it('track has sunken background', () => {
    render(<ProgressBar value={45} />)
    expect(screen.getByRole('progressbar')).toHaveStyle({
      backgroundColor: 'var(--sunken)',
    })
  })

  it('track has 2px ink border', () => {
    render(<ProgressBar value={45} />)
    const track = screen.getByRole('progressbar')
    // jsdom getComputedStyle drops var() for border-color, so check inline style
    expect(track.style.borderWidth).toBe('2px')
    expect(track.style.borderStyle).toBe('solid')
    expect(track.style.borderColor).toBe('var(--ink)')
  })

  it('track has xs border radius', () => {
    render(<ProgressBar value={45} />)
    expect(screen.getByRole('progressbar')).toHaveStyle({
      borderRadius: 'var(--radius-xs)',
    })
  })
})

// ---------------------------------------------------------------------------
// Fill styling — primary background
// ---------------------------------------------------------------------------

describe('ProgressBar — fill styling', () => {
  it('fill has primary background', () => {
    render(<ProgressBar value={45} />)
    const fill = screen.getByRole('progressbar').firstElementChild!
    expect(fill).toHaveStyle({ backgroundColor: 'var(--primary)' })
  })
})

// ---------------------------------------------------------------------------
// className passthrough
// ---------------------------------------------------------------------------

describe('ProgressBar — className passthrough', () => {
  it('merges className on root element', () => {
    render(<ProgressBar value={45} className="my-progress" />)
    expect(screen.getByRole('progressbar').parentElement).toHaveClass('my-progress')
  })
})
