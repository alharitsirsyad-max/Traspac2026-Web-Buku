import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import ChipGenre from '@/components/ui/ChipGenre'

describe('ChipGenre', () => {
  it('renders genre label', () => {
    render(
      <ChipGenre genreId={1} label="Romansa" selected={false} onToggle={vi.fn()} selectedCount={0} />,
    )
    expect(screen.getByText('Romansa')).toBeInTheDocument()
  })

  it('has role="checkbox"', () => {
    render(
      <ChipGenre genreId={1} label="Romansa" selected={false} onToggle={vi.fn()} selectedCount={0} />,
    )
    expect(screen.getByRole('checkbox')).toBeInTheDocument()
  })

  it('aria-checked=false when not selected', () => {
    render(
      <ChipGenre genreId={1} label="Romansa" selected={false} onToggle={vi.fn()} selectedCount={0} />,
    )
    expect(screen.getByRole('checkbox')).toHaveAttribute('aria-checked', 'false')
  })

  it('aria-checked=true when selected', () => {
    render(
      <ChipGenre genreId={1} label="Romansa" selected={true} onToggle={vi.fn()} selectedCount={1} />,
    )
    expect(screen.getByRole('checkbox')).toHaveAttribute('aria-checked', 'true')
  })

  it('calls onToggle with genreId when clicked', () => {
    const onToggle = vi.fn()
    render(
      <ChipGenre genreId={2} label="Fantasi" selected={false} onToggle={onToggle} selectedCount={0} />,
    )
    fireEvent.click(screen.getByRole('checkbox'))
    expect(onToggle).toHaveBeenCalledWith(2)
  })

  it('calls onToggle on Space key', () => {
    const onToggle = vi.fn()
    render(
      <ChipGenre genreId={3} label="Fiksi Ilmiah" selected={false} onToggle={onToggle} selectedCount={0} />,
    )
    fireEvent.keyDown(screen.getByRole('checkbox'), { key: ' ' })
    expect(onToggle).toHaveBeenCalledWith(3)
  })

  it('calls onToggle on Enter key', () => {
    const onToggle = vi.fn()
    render(
      <ChipGenre genreId={4} label="Horor" selected={true} onToggle={onToggle} selectedCount={1} />,
    )
    fireEvent.keyDown(screen.getByRole('checkbox'), { key: 'Enter' })
    expect(onToggle).toHaveBeenCalledWith(4)
  })

  it('is disabled when selectedCount >= maxSelections and not currently selected', () => {
    render(
      <ChipGenre genreId={5} label="Misteri" selected={false} onToggle={vi.fn()} selectedCount={5} />,
    )
    expect(screen.getByRole('checkbox')).toBeDisabled()
  })

  it('is NOT disabled when selected even if count >= maxSelections', () => {
    render(
      <ChipGenre genreId={5} label="Misteri" selected={true} onToggle={vi.fn()} selectedCount={5} />,
    )
    expect(screen.getByRole('checkbox')).not.toBeDisabled()
  })

  it('does not call onToggle when disabled (click)', () => {
    const onToggle = vi.fn()
    render(
      <ChipGenre genreId={5} label="Misteri" selected={false} onToggle={onToggle} selectedCount={5} />,
    )
    fireEvent.click(screen.getByRole('checkbox'))
    expect(onToggle).not.toHaveBeenCalled()
  })

  it('does not call onToggle on Space key when disabled', () => {
    const onToggle = vi.fn()
    render(
      <ChipGenre genreId={5} label="Misteri" selected={false} onToggle={onToggle} selectedCount={5} />,
    )
    fireEvent.keyDown(screen.getByRole('checkbox'), { key: ' ' })
    expect(onToggle).not.toHaveBeenCalled()
  })

  it('does not call onToggle on Enter key when disabled', () => {
    const onToggle = vi.fn()
    render(
      <ChipGenre genreId={5} label="Misteri" selected={false} onToggle={onToggle} selectedCount={5} />,
    )
    fireEvent.keyDown(screen.getByRole('checkbox'), { key: 'Enter' })
    expect(onToggle).not.toHaveBeenCalled()
  })

  it('shows checkmark icon (SVG) when selected', () => {
    const { container } = render(
      <ChipGenre genreId={1} label="Romansa" selected={true} onToggle={vi.fn()} selectedCount={1} />,
    )
    // Check icon from lucide-react renders as an inline SVG
    const svg = container.querySelector('svg')
    expect(svg).toBeInTheDocument()
  })

  it('does not show checkmark icon when unselected', () => {
    const { container } = render(
      <ChipGenre genreId={1} label="Romansa" selected={false} onToggle={vi.fn()} selectedCount={0} />,
    )
    const svg = container.querySelector('svg')
    expect(svg).not.toBeInTheDocument()
  })

  it('shows title "Maksimal 5 genre" when disabled due to max selections', () => {
    render(
      <ChipGenre genreId={5} label="Misteri" selected={false} onToggle={vi.fn()} selectedCount={5} />,
    )
    expect(screen.getByRole('checkbox')).toHaveAttribute('title', 'Maksimal 5 genre')
  })

  it('does not show max-selections title when not disabled', () => {
    render(
      <ChipGenre genreId={5} label="Misteri" selected={false} onToggle={vi.fn()} selectedCount={2} />,
    )
    expect(screen.getByRole('checkbox')).not.toHaveAttribute('title')
  })

  it('sets aria-disabled="true" when disabled', () => {
    render(
      <ChipGenre genreId={5} label="Misteri" selected={false} onToggle={vi.fn()} selectedCount={5} />,
    )
    expect(screen.getByRole('checkbox')).toHaveAttribute('aria-disabled', 'true')
  })

  it('does not set aria-disabled when not disabled', () => {
    render(
      <ChipGenre genreId={5} label="Misteri" selected={false} onToggle={vi.fn()} selectedCount={2} />,
    )
    expect(screen.getByRole('checkbox')).toHaveAttribute('aria-disabled', 'false')
  })

  // genreId=1 → spine 'sakura' per lib/genres.ts
  it('uses spine color background when selected (var(--spine-{name}))', () => {
    render(
      <ChipGenre genreId={1} label="Romansa" selected={true} onToggle={vi.fn()} selectedCount={1} />,
    )
    const chip = screen.getByRole('checkbox')
    const styleAttr = chip.getAttribute('style') ?? ''
    expect(styleAttr).toContain('var(--spine-sakura)')
  })

  it('uses tint color background when unselected (var(--tint-{name}))', () => {
    render(
      <ChipGenre genreId={1} label="Romansa" selected={false} onToggle={vi.fn()} selectedCount={0} />,
    )
    const chip = screen.getByRole('checkbox')
    const styleAttr = chip.getAttribute('style') ?? ''
    expect(styleAttr).toContain('var(--tint-sakura)')
  })

  it('uses spine color consistent with lib/genres.ts mapping for another genre', () => {
    // genreId=6 → 'kunyit' per lib/genres.ts (Komedi)
    const { rerender } = render(
      <ChipGenre genreId={6} label="Komedi" selected={true} onToggle={vi.fn()} selectedCount={1} />,
    )
    expect(screen.getByRole('checkbox').getAttribute('style') ?? '').toContain('var(--spine-kunyit)')

    rerender(
      <ChipGenre genreId={6} label="Komedi" selected={false} onToggle={vi.fn()} selectedCount={0} />,
    )
    expect(screen.getByRole('checkbox').getAttribute('style') ?? '').toContain('var(--tint-kunyit)')
  })

  it('respects custom maxSelections prop', () => {
    render(
      <ChipGenre genreId={8} label="Puisi & Prosa" selected={false} onToggle={vi.fn()} selectedCount={3} maxSelections={3} />,
    )
    expect(screen.getByRole('checkbox')).toBeDisabled()
    expect(screen.getByRole('checkbox')).toHaveAttribute('title', 'Maksimal 5 genre')
  })
})
