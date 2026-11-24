import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import KartuPilih from '@/components/ui/KartuPilih'

describe('KartuPilih', () => {
  it('renders label text', () => {
    render(<KartuPilih label="Tampil dengan namaku" value="named" checked={false} onChange={vi.fn()} />)
    expect(screen.getByText('Tampil dengan namaku')).toBeInTheDocument()
  })

  it('renders description when provided', () => {
    render(
      <KartuPilih label="Anonim" description="Namamu disembunyikan" value="anon" checked={false} onChange={vi.fn()} />,
    )
    expect(screen.getByText('Namamu disembunyikan')).toBeInTheDocument()
  })

  it('does not render description when not provided', () => {
    render(<KartuPilih label="Pilihan" value="a" checked={false} onChange={vi.fn()} />)
    expect(screen.queryByText('Description')).not.toBeInTheDocument()
  })

  it('has role="radio" by default (mode="radio")', () => {
    render(<KartuPilih label="Pilihan" value="a" checked={false} onChange={vi.fn()} />)
    expect(screen.getByRole('radio')).toBeInTheDocument()
  })

  it('has role="checkbox" when mode="checkbox"', () => {
    render(<KartuPilih label="Alasan" value="spam" checked={false} onChange={vi.fn()} mode="checkbox" />)
    expect(screen.getByRole('checkbox')).toBeInTheDocument()
  })

  it('aria-checked reflects checked prop', () => {
    const { rerender } = render(<KartuPilih label="Pilihan" value="a" checked={false} onChange={vi.fn()} />)
    expect(screen.getByRole('radio')).toHaveAttribute('aria-checked', 'false')
    rerender(<KartuPilih label="Pilihan" value="a" checked={true} onChange={vi.fn()} />)
    expect(screen.getByRole('radio')).toHaveAttribute('aria-checked', 'true')
  })

  it('calls onChange with value when clicked', () => {
    const onChange = vi.fn()
    render(<KartuPilih label="Pilihan A" value="a" checked={false} onChange={onChange} />)
    fireEvent.click(screen.getByRole('radio'))
    expect(onChange).toHaveBeenCalledWith('a')
  })

  it('calls onChange on Space key', () => {
    const onChange = vi.fn()
    render(<KartuPilih label="Pilihan A" value="a" checked={false} onChange={onChange} />)
    fireEvent.keyDown(screen.getByRole('radio'), { key: ' ' })
    expect(onChange).toHaveBeenCalledWith('a')
  })

  it('calls onChange on Enter key', () => {
    const onChange = vi.fn()
    render(<KartuPilih label="Pilihan A" value="a" checked={false} onChange={onChange} />)
    fireEvent.keyDown(screen.getByRole('radio'), { key: 'Enter' })
    expect(onChange).toHaveBeenCalledWith('a')
  })

  it('does not call onChange when disabled (click)', () => {
    const onChange = vi.fn()
    render(<KartuPilih label="Pilihan A" value="a" checked={false} onChange={onChange} disabled />)
    fireEvent.click(screen.getByRole('radio'))
    expect(onChange).not.toHaveBeenCalled()
  })

  it('does not call onChange on Space key when disabled', () => {
    const onChange = vi.fn()
    render(<KartuPilih label="Pilihan A" value="a" checked={false} onChange={onChange} disabled />)
    fireEvent.keyDown(screen.getByRole('radio'), { key: ' ' })
    expect(onChange).not.toHaveBeenCalled()
  })

  it('does not call onChange on Enter key when disabled', () => {
    const onChange = vi.fn()
    render(<KartuPilih label="Pilihan A" value="a" checked={false} onChange={onChange} disabled />)
    fireEvent.keyDown(screen.getByRole('radio'), { key: 'Enter' })
    expect(onChange).not.toHaveBeenCalled()
  })

  it('sets aria-disabled when disabled', () => {
    render(<KartuPilih label="Pilihan A" value="a" checked={false} onChange={vi.fn()} disabled />)
    expect(screen.getByRole('radio')).toHaveAttribute('aria-disabled', 'true')
  })

  it('sets tabIndex to 0 when not disabled', () => {
    render(<KartuPilih label="Pilihan A" value="a" checked={false} onChange={vi.fn()} />)
    expect(screen.getByRole('radio')).toHaveAttribute('tabindex', '0')
  })

  it('sets tabIndex to -1 when disabled', () => {
    render(<KartuPilih label="Pilihan A" value="a" checked={false} onChange={vi.fn()} disabled />)
    expect(screen.getByRole('radio')).toHaveAttribute('tabindex', '-1')
  })

  it('shows checkmark icon (SVG) when checked', () => {
    const { container } = render(
      <KartuPilih label="Pilihan A" value="a" checked={true} onChange={vi.fn()} />,
    )
    // Check icon from lucide-react renders as an inline SVG
    const svg = container.querySelector('svg')
    expect(svg).toBeInTheDocument()
  })

  it('does not show checkmark icon when unchecked', () => {
    const { container } = render(
      <KartuPilih label="Pilihan A" value="a" checked={false} onChange={vi.fn()} />,
    )
    const svg = container.querySelector('svg')
    expect(svg).not.toBeInTheDocument()
  })

  it('selectedVariant="info" uses link-tint background when checked', () => {
    render(
      <KartuPilih label="Alasan" value="spam" checked={true} onChange={vi.fn()} selectedVariant="info" />,
    )
    const card = screen.getByRole('radio')
    const styleAttr = card.getAttribute('style') ?? ''
    expect(styleAttr).toContain('var(--link-tint)')
  })

  it('selectedVariant="primary" (default) uses primary background when checked', () => {
    render(<KartuPilih label="Pilihan" value="a" checked={true} onChange={vi.fn()} />)
    const card = screen.getByRole('radio')
    const styleAttr = card.getAttribute('style') ?? ''
    expect(styleAttr).toContain('var(--primary)')
  })

  it('uses surface background when unchecked', () => {
    render(<KartuPilih label="Pilihan" value="a" checked={false} onChange={vi.fn()} />)
    const card = screen.getByRole('radio')
    const styleAttr = card.getAttribute('style') ?? ''
    expect(styleAttr).toContain('var(--surface)')
  })

  it('hidden input has type="radio" by default', () => {
    const { container } = render(
      <KartuPilih label="Pilihan" value="a" checked={false} onChange={vi.fn()} name="group1" />,
    )
    const input = container.querySelector('input')
    expect(input).not.toBeNull()
    expect(input).toHaveAttribute('type', 'radio')
  })

  it('hidden input has type="checkbox" when mode is checkbox', () => {
    const { container } = render(
      <KartuPilih label="Alasan" value="spam" checked={false} onChange={vi.fn()} mode="checkbox" name="reasons" />,
    )
    const input = container.querySelector('input')
    expect(input).not.toBeNull()
    expect(input).toHaveAttribute('type', 'checkbox')
  })

  it('hidden input has correct name, value, and checked attributes', () => {
    const { container } = render(
      <KartuPilih label="Pilihan" value="opt-a" checked={true} onChange={vi.fn()} name="group1" />,
    )
    const input = container.querySelector('input')
    expect(input).not.toBeNull()
    expect(input).toHaveAttribute('name', 'group1')
    expect(input).toHaveAttribute('value', 'opt-a')
    expect(input).toBeChecked()
  })

  it('hidden input reflects unchecked state', () => {
    const { container } = render(
      <KartuPilih label="Pilihan" value="opt-a" checked={false} onChange={vi.fn()} name="group1" />,
    )
    const input = container.querySelector('input')
    expect(input).not.toBeNull()
    expect(input).not.toBeChecked()
  })

  it('hidden input is aria-hidden and removed from tab order', () => {
    const { container } = render(
      <KartuPilih label="Pilihan" value="a" checked={false} onChange={vi.fn()} />,
    )
    const input = container.querySelector('input')
    expect(input).not.toBeNull()
    expect(input).toHaveAttribute('aria-hidden', 'true')
    expect(input).toHaveAttribute('tabindex', '-1')
  })
})
