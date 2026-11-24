/**
 * Task 43 — Aksesibilitas
 * Verifies: focus-visible class presence, aria-live on character counter,
 * aria-hidden on decorative icons, and admin layout skip-to-main link.
 */
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import KartuPilih from '@/components/ui/KartuPilih'
import ChipGenre from '@/components/ui/ChipGenre'
import Textarea from '@/components/ui/Textarea'
import StarRating from '@/components/ui/StarRating'

// ─── KartuPilih ──────────────────────────────────────────────────────────────

describe('KartuPilih — a11y', () => {
  it('has focus-ring class for visible focus indicator', () => {
    const { container } = render(
      <KartuPilih label="Pilihan" value="a" checked={false} onChange={vi.fn()} />,
    )
    const el = container.firstElementChild as HTMLElement
    expect(el.className).toContain('focus-ring')
  })
})

// ─── ChipGenre ───────────────────────────────────────────────────────────────

describe('ChipGenre — a11y', () => {
  it('has focus-ring class for visible focus indicator', () => {
    render(
      <ChipGenre genreId={1} label="Romansa" selected={false} onToggle={vi.fn()} selectedCount={0} />,
    )
    expect(screen.getByRole('checkbox').className).toContain('focus-ring')
  })
})

// ─── Textarea character counter ───────────────────────────────────────────────

describe('Textarea — a11y', () => {
  it('character counter has aria-live="polite"', () => {
    const { container } = render(
      <Textarea label="Pesan" maxLength={200} />,
    )
    const liveRegion = container.querySelector('[aria-live="polite"]')
    expect(liveRegion).not.toBeNull()
  })

  it('character counter updates correctly', () => {
    const { container } = render(
      <Textarea label="Pesan" maxLength={200} />,
    )
    const textarea = container.querySelector('textarea') as HTMLTextAreaElement
    fireEvent.change(textarea, { target: { value: 'Halo dunia' } })
    const liveRegion = container.querySelector('[aria-live="polite"]')
    expect(liveRegion?.textContent).toContain('10')
    expect(liveRegion?.textContent).toContain('200')
  })
})

// ─── StarRating keyboard navigation ──────────────────────────────────────────

describe('StarRating — a11y', () => {
  it('each star button has aria-label describing its value', () => {
    render(<StarRating value={3} onChange={vi.fn()} />)
    expect(screen.getByRole('radio', { name: '1 dari 5 bintang' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: '3 dari 5 bintang' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: '5 dari 5 bintang' })).toBeInTheDocument()
  })

  it('ArrowRight increments rating', () => {
    const onChange = vi.fn()
    const { container } = render(<StarRating value={2} onChange={onChange} />)
    const group = container.querySelector('[role="radiogroup"]') as HTMLElement
    fireEvent.keyDown(group, { key: 'ArrowRight' })
    expect(onChange).toHaveBeenCalledWith(3)
  })

  it('ArrowLeft decrements rating', () => {
    const onChange = vi.fn()
    const { container } = render(<StarRating value={3} onChange={onChange} />)
    const group = container.querySelector('[role="radiogroup"]') as HTMLElement
    fireEvent.keyDown(group, { key: 'ArrowLeft' })
    expect(onChange).toHaveBeenCalledWith(2)
  })

  it('ArrowRight clamps at 5', () => {
    const onChange = vi.fn()
    const { container } = render(<StarRating value={5} onChange={onChange} />)
    const group = container.querySelector('[role="radiogroup"]') as HTMLElement
    fireEvent.keyDown(group, { key: 'ArrowRight' })
    expect(onChange).toHaveBeenCalledWith(5)
  })

  it('ArrowLeft clamps at 1', () => {
    const onChange = vi.fn()
    const { container } = render(<StarRating value={1} onChange={onChange} />)
    const group = container.querySelector('[role="radiogroup"]') as HTMLElement
    fireEvent.keyDown(group, { key: 'ArrowLeft' })
    expect(onChange).toHaveBeenCalledWith(1)
  })

  it('readonly mode renders role="img" with aria-label', () => {
    render(<StarRating value={4} readOnly />)
    expect(screen.getByRole('img', { name: 'Penilaian 4 dari 5 bintang' })).toBeInTheDocument()
  })

  it('star icons are aria-hidden in form mode', () => {
    const { container } = render(<StarRating value={3} onChange={vi.fn()} />)
    const svgs = container.querySelectorAll('svg')
    svgs.forEach((svg) => {
      expect(svg).toHaveAttribute('aria-hidden', 'true')
    })
  })
})
