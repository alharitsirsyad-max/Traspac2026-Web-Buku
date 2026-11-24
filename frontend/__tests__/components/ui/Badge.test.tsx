import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import Badge from '@/components/ui/Badge'

// ---------------------------------------------------------------------------
// Age badge
// ---------------------------------------------------------------------------

describe('Badge — age variant', () => {
  const AGE_VALUES = ['Semua Umur', '13+', '17+', '21+'] as const

  AGE_VALUES.forEach((value) => {
    it(`renders label "${value}" correctly`, () => {
      render(<Badge variant="age" value={value} />)
      expect(screen.getByText(value)).toBeInTheDocument()
    })
  })

  it('has surface background', () => {
    render(<Badge variant="age" value="Semua Umur" />)
    expect(screen.getByText('Semua Umur')).toHaveStyle({
      backgroundColor: 'var(--surface)',
    })
  })

  it('has font-weight 700', () => {
    render(<Badge variant="age" value="17+" />)
    expect(screen.getByText('17+')).toHaveStyle({ fontWeight: '700' })
  })

  it('has pill border-radius', () => {
    render(<Badge variant="age" value="21+" />)
    expect(screen.getByText('21+')).toHaveStyle({
      borderRadius: 'var(--radius-pill)',
    })
  })

  it('has ink border', () => {
    render(<Badge variant="age" value="13+" />)
    const el = screen.getByText('13+')
    // jsdom getComputedStyle drops var() for border-color, so check inline style
    expect(el.style.borderWidth).toBe('2px')
    expect(el.style.borderStyle).toBe('solid')
    expect(el.style.borderColor).toBe('var(--ink)')
  })
})

// ---------------------------------------------------------------------------
// Report status badge
// ---------------------------------------------------------------------------

describe('Badge — report-status variant', () => {
  it('renders "Menunggu" for pending status', () => {
    render(<Badge variant="report-status" value="pending" />)
    expect(screen.getByText('Menunggu')).toBeInTheDocument()
  })

  it('renders "Diproses" for processing status', () => {
    render(<Badge variant="report-status" value="processing" />)
    expect(screen.getByText('Diproses')).toBeInTheDocument()
  })

  it('renders "Selesai" for resolved status', () => {
    render(<Badge variant="report-status" value="resolved" />)
    expect(screen.getByText('Selesai')).toBeInTheDocument()
  })

  it('pending badge has warning-tint background', () => {
    render(<Badge variant="report-status" value="pending" />)
    expect(screen.getByText('Menunggu')).toHaveStyle({
      backgroundColor: 'var(--warning-tint)',
    })
  })

  it('pending badge has warning text color', () => {
    render(<Badge variant="report-status" value="pending" />)
    expect(screen.getByText('Menunggu')).toHaveStyle({
      color: 'var(--warning)',
    })
  })

  it('processing badge has link-tint background', () => {
    render(<Badge variant="report-status" value="processing" />)
    expect(screen.getByText('Diproses')).toHaveStyle({
      backgroundColor: 'var(--link-tint)',
    })
  })

  it('processing badge has link text color', () => {
    render(<Badge variant="report-status" value="processing" />)
    expect(screen.getByText('Diproses')).toHaveStyle({
      color: 'var(--link)',
    })
  })

  it('resolved badge has success-tint background', () => {
    render(<Badge variant="report-status" value="resolved" />)
    expect(screen.getByText('Selesai')).toHaveStyle({
      backgroundColor: 'var(--success-tint)',
    })
  })

  it('resolved badge has success text color', () => {
    render(<Badge variant="report-status" value="resolved" />)
    expect(screen.getByText('Selesai')).toHaveStyle({
      color: 'var(--success)',
    })
  })

  it('all report status badges have pill border-radius', () => {
    const { rerender } = render(<Badge variant="report-status" value="pending" />)
    expect(screen.getByText('Menunggu')).toHaveStyle({
      borderRadius: 'var(--radius-pill)',
    })

    rerender(<Badge variant="report-status" value="processing" />)
    expect(screen.getByText('Diproses')).toHaveStyle({
      borderRadius: 'var(--radius-pill)',
    })

    rerender(<Badge variant="report-status" value="resolved" />)
    expect(screen.getByText('Selesai')).toHaveStyle({
      borderRadius: 'var(--radius-pill)',
    })
  })
})

// ---------------------------------------------------------------------------
// Anon stamp
// ---------------------------------------------------------------------------

describe('Badge — anon variant', () => {
  it('renders "Anonim #3" for anonNumber=3', () => {
    render(<Badge variant="anon" anonNumber={3} />)
    expect(screen.getByText('Anonim #3')).toBeInTheDocument()
  })

  it('renders "Anonim #42" for anonNumber=42', () => {
    render(<Badge variant="anon" anonNumber={42} />)
    expect(screen.getByText('Anonim #42')).toBeInTheDocument()
  })

  it('has transform rotate(-2deg)', () => {
    render(<Badge variant="anon" anonNumber={1} />)
    expect(screen.getByText('Anonim #1')).toHaveStyle({
      transform: 'rotate(-2deg)',
    })
  })

  it('has dashed border style', () => {
    render(<Badge variant="anon" anonNumber={7} />)
    const el = screen.getByText('Anonim #7')
    // jsdom getComputedStyle drops var() for border-color, so check inline style
    expect(el.style.borderWidth).toBe('2px')
    expect(el.style.borderStyle).toBe('dashed')
    expect(el.style.borderColor).toBe('var(--ink)')
  })

  it('has xs border-radius', () => {
    render(<Badge variant="anon" anonNumber={5} />)
    expect(screen.getByText('Anonim #5')).toHaveStyle({
      borderRadius: 'var(--radius-xs)',
    })
  })

  it('has font-weight 700', () => {
    render(<Badge variant="anon" anonNumber={2} />)
    expect(screen.getByText('Anonim #2')).toHaveStyle({ fontWeight: '700' })
  })
})

// ---------------------------------------------------------------------------
// Author label
// ---------------------------------------------------------------------------

describe('Badge — author variant', () => {
  it('renders "Penulis"', () => {
    render(<Badge variant="author" />)
    expect(screen.getByText('Penulis')).toBeInTheDocument()
  })

  it('has primary background', () => {
    render(<Badge variant="author" />)
    expect(screen.getByText('Penulis')).toHaveStyle({
      backgroundColor: 'var(--primary)',
    })
  })

  it('has font-weight 700', () => {
    render(<Badge variant="author" />)
    expect(screen.getByText('Penulis')).toHaveStyle({ fontWeight: '700' })
  })

  it('has pill border-radius', () => {
    render(<Badge variant="author" />)
    expect(screen.getByText('Penulis')).toHaveStyle({
      borderRadius: 'var(--radius-pill)',
    })
  })

  it('has ink border', () => {
    render(<Badge variant="author" />)
    const el = screen.getByText('Penulis')
    // jsdom getComputedStyle drops var() for border-color, so check inline style
    expect(el.style.borderWidth).toBe('2px')
    expect(el.style.borderStyle).toBe('solid')
    expect(el.style.borderColor).toBe('var(--ink)')
  })
})

// ---------------------------------------------------------------------------
// className passthrough
// ---------------------------------------------------------------------------

describe('Badge — className passthrough', () => {
  it('merges extra className on age badge', () => {
    render(<Badge variant="age" value="13+" className="mt-2" />)
    expect(screen.getByText('13+')).toHaveClass('mt-2')
  })

  it('merges extra className on author badge', () => {
    render(<Badge variant="author" className="ml-4" />)
    expect(screen.getByText('Penulis')).toHaveClass('ml-4')
  })
})
