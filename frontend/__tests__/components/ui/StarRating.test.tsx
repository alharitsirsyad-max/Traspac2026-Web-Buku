import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import StarRating from '@/components/ui/StarRating'

describe('StarRating', () => {
  describe('form mode (onChange provided)', () => {
    it('renders 5 star buttons in a radio group', () => {
      render(<StarRating value={0} onChange={vi.fn()} />)
      expect(screen.getAllByRole('radio')).toHaveLength(5)
    })

    it('container has role radiogroup', () => {
      render(<StarRating value={0} onChange={vi.fn()} />)
      expect(screen.getByRole('radiogroup')).toBeInTheDocument()
    })

    it('each star is a radio', () => {
      render(<StarRating value={0} onChange={vi.fn()} />)
      const stars = screen.getAllByRole('radio')
      expect(stars).toHaveLength(5)
      stars.forEach((star) => {
        expect(star.tagName).toBe('BUTTON')
      })
    })

    it('each star has aria-label "N dari 5 bintang"', () => {
      render(<StarRating value={0} onChange={vi.fn()} />)
      const stars = screen.getAllByRole('radio')
      stars.forEach((star, i) => {
        expect(star).toHaveAttribute('aria-label', `${i + 1} dari 5 bintang`)
      })
    })

    it('aria-checked reflects current value', () => {
      render(<StarRating value={3} onChange={vi.fn()} />)
      const stars = screen.getAllByRole('radio')
      expect(stars[0]).toHaveAttribute('aria-checked', 'false')
      expect(stars[1]).toHaveAttribute('aria-checked', 'false')
      expect(stars[2]).toHaveAttribute('aria-checked', 'true')
      expect(stars[3]).toHaveAttribute('aria-checked', 'false')
      expect(stars[4]).toHaveAttribute('aria-checked', 'false')
    })

    it('no star is checked when value is 0', () => {
      render(<StarRating value={0} onChange={vi.fn()} />)
      const stars = screen.getAllByRole('radio')
      stars.forEach((star) => {
        expect(star).toHaveAttribute('aria-checked', 'false')
      })
    })

    it('clicking a star calls onChange with that value', () => {
      const onChange = vi.fn()
      render(<StarRating value={0} onChange={onChange} />)
      const stars = screen.getAllByRole('radio')
      fireEvent.click(stars[3]) // bintang ke-4
      expect(onChange).toHaveBeenCalledWith(4)
    })

    it('ArrowRight increases rating', () => {
      const onChange = vi.fn()
      render(<StarRating value={3} onChange={onChange} />)
      fireEvent.keyDown(screen.getByRole('radiogroup'), { key: 'ArrowRight' })
      expect(onChange).toHaveBeenCalledWith(4)
    })

    it('ArrowLeft decreases rating', () => {
      const onChange = vi.fn()
      render(<StarRating value={3} onChange={onChange} />)
      fireEvent.keyDown(screen.getByRole('radiogroup'), { key: 'ArrowLeft' })
      expect(onChange).toHaveBeenCalledWith(2)
    })

    it('ArrowRight clamps at 5', () => {
      const onChange = vi.fn()
      render(<StarRating value={5} onChange={onChange} />)
      fireEvent.keyDown(screen.getByRole('radiogroup'), { key: 'ArrowRight' })
      expect(onChange).toHaveBeenCalledWith(5)
    })

    it('ArrowLeft clamps at 1', () => {
      const onChange = vi.fn()
      render(<StarRating value={1} onChange={onChange} />)
      fireEvent.keyDown(screen.getByRole('radiogroup'), { key: 'ArrowLeft' })
      expect(onChange).toHaveBeenCalledWith(1)
    })

    it('keyboard works when fired on a star button (event bubbles)', () => {
      const onChange = vi.fn()
      render(<StarRating value={2} onChange={onChange} />)
      const stars = screen.getAllByRole('radio')
      fireEvent.keyDown(stars[0], { key: 'ArrowRight' })
      expect(onChange).toHaveBeenCalledWith(3)
      fireEvent.keyDown(stars[4], { key: 'ArrowLeft' })
      expect(onChange).toHaveBeenLastCalledWith(1)
    })

    it('other keys do not call onChange', () => {
      const onChange = vi.fn()
      render(<StarRating value={3} onChange={onChange} />)
      fireEvent.keyDown(screen.getByRole('radiogroup'), { key: 'Enter' })
      fireEvent.keyDown(screen.getByRole('radiogroup'), { key: ' ' })
      expect(onChange).not.toHaveBeenCalled()
    })

    it('correct number of stars filled based on value', () => {
      const { container } = render(<StarRating value={3} onChange={vi.fn()} />)
      const svgs = container.querySelectorAll('svg')
      expect(svgs).toHaveLength(5)
      const filled = Array.from(svgs).filter((s) => s.getAttribute('fill') === 'var(--primary)')
      expect(filled).toHaveLength(3)
      const empty = Array.from(svgs).filter((s) => s.getAttribute('fill') === 'var(--surface)')
      expect(empty).toHaveLength(2)
    })

    it('filled stars use --primary, empty stars use --surface', () => {
      const { container } = render(<StarRating value={2} onChange={vi.fn()} />)
      const svgs = container.querySelectorAll('svg')
      expect(svgs[0].getAttribute('fill')).toBe('var(--primary)')
      expect(svgs[1].getAttribute('fill')).toBe('var(--primary)')
      expect(svgs[2].getAttribute('fill')).toBe('var(--surface)')
      expect(svgs[3].getAttribute('fill')).toBe('var(--surface)')
      expect(svgs[4].getAttribute('fill')).toBe('var(--surface)')
    })

    it('all stars use --ink stroke 2px', () => {
      const { container } = render(<StarRating value={3} onChange={vi.fn()} />)
      const svgs = container.querySelectorAll('svg')
      svgs.forEach((svg) => {
        expect(svg.getAttribute('stroke')).toBe('var(--ink)')
        expect(svg.getAttribute('stroke-width')).toBe('2')
      })
    })

    it('form mode stars are 36px', () => {
      const { container } = render(<StarRating value={3} onChange={vi.fn()} />)
      const svg = container.querySelector('svg')!
      expect(svg.getAttribute('width')).toBe('36')
      expect(svg.getAttribute('height')).toBe('36')
    })

    it('touch target min 44px on buttons (even though star is 36px)', () => {
      render(<StarRating value={0} onChange={vi.fn()} />)
      const stars = screen.getAllByRole('radio')
      expect(stars[0].style.minWidth).toBe('44px')
      expect(stars[0].style.minHeight).toBe('44px')
    })

    it('checked star is in tab order, others are not (roving tabindex)', () => {
      render(<StarRating value={3} onChange={vi.fn()} />)
      const stars = screen.getAllByRole('radio')
      expect(stars[2]).toHaveAttribute('tabindex', '0')
      expect(stars[0]).toHaveAttribute('tabindex', '-1')
      expect(stars[4]).toHaveAttribute('tabindex', '-1')
    })

    it('first star is tab stop when no rating yet', () => {
      render(<StarRating value={0} onChange={vi.fn()} />)
      const stars = screen.getAllByRole('radio')
      expect(stars[0]).toHaveAttribute('tabindex', '0')
      expect(stars[1]).toHaveAttribute('tabindex', '-1')
    })
  })

  describe('readonly mode (no onChange)', () => {
    it('renders no buttons, just display stars', () => {
      render(<StarRating value={3} />)
      expect(screen.queryByRole('radio')).not.toBeInTheDocument()
      expect(screen.queryAllByRole('button')).toHaveLength(0)
    })

    it('renders display stars at 18px', () => {
      const { container } = render(<StarRating value={3} />)
      const svgs = container.querySelectorAll('svg')
      expect(svgs).toHaveLength(5)
      svgs.forEach((svg) => {
        expect(svg.getAttribute('width')).toBe('18')
        expect(svg.getAttribute('height')).toBe('18')
      })
    })

    it('correct number filled in readonly', () => {
      const { container } = render(<StarRating value={4} />)
      const svgs = container.querySelectorAll('svg')
      const filled = Array.from(svgs).filter((s) => s.getAttribute('fill') === 'var(--primary)')
      expect(filled).toHaveLength(4)
    })

    it('filled use --primary, empty use --surface (CSS variables)', () => {
      const { container } = render(<StarRating value={2} />)
      const svgs = container.querySelectorAll('svg')
      expect(svgs[0].getAttribute('fill')).toBe('var(--primary)')
      expect(svgs[1].getAttribute('fill')).toBe('var(--primary)')
      expect(svgs[2].getAttribute('fill')).toBe('var(--surface)')
      expect(svgs[3].getAttribute('fill')).toBe('var(--surface)')
      expect(svgs[4].getAttribute('fill')).toBe('var(--surface)')
    })

    it('all readonly stars use --ink stroke 2px', () => {
      const { container } = render(<StarRating value={3} />)
      const svgs = container.querySelectorAll('svg')
      svgs.forEach((svg) => {
        expect(svg.getAttribute('stroke')).toBe('var(--ink)')
        expect(svg.getAttribute('stroke-width')).toBe('2')
      })
    })

    it('has accessible label for the group', () => {
      render(<StarRating value={3} />)
      expect(screen.getByRole('img', { name: /penilaian 3 dari 5 bintang/i })).toBeInTheDocument()
    })

    it('clicking does not call onChange', () => {
      const onChange = vi.fn()
      const { container } = render(<StarRating value={3} readOnly onChange={onChange} />)
      const svg = container.querySelector('svg')!
      fireEvent.click(svg)
      expect(onChange).not.toHaveBeenCalled()
    })
  })

  describe('readOnly prop override', () => {
    it('readOnly=true forces readonly even with onChange provided', () => {
      const onChange = vi.fn()
      render(<StarRating value={3} onChange={onChange} readOnly />)
      expect(screen.queryByRole('radio')).not.toBeInTheDocument()
      expect(screen.queryAllByRole('button')).toHaveLength(0)
    })

    it('readOnly forces 18px display size', () => {
      const { container } = render(<StarRating value={3} onChange={vi.fn()} readOnly />)
      expect(container.querySelector('svg')!.getAttribute('width')).toBe('18')
    })

    it('clicking in readOnly does not call onChange', () => {
      const onChange = vi.fn()
      const { container } = render(<StarRating value={3} onChange={onChange} readOnly />)
      fireEvent.click(container.querySelector('svg')!)
      expect(onChange).not.toHaveBeenCalled()
    })
  })

  describe('explicit size prop', () => {
    it('size="display" shrinks form-mode stars to 18px while staying interactive', () => {
      const { container } = render(<StarRating value={3} onChange={vi.fn()} size="display" />)
      expect(screen.getAllByRole('radio')).toHaveLength(5)
      expect(container.querySelector('svg')!.getAttribute('width')).toBe('18')
    })

    it('readonly with size="form" renders 36px stars', () => {
      const { container } = render(<StarRating value={3} size="form" />)
      expect(container.querySelector('svg')!.getAttribute('width')).toBe('36')
    })
  })
})
