import { describe, it, expect, vi } from 'vitest'
import { createRef } from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import Button from '@/components/ui/Button'

describe('Button', () => {
  it('renders with btn-primary class by default', () => {
    render(<Button>Klik</Button>)
    expect(screen.getByRole('button')).toHaveClass('btn-primary')
  })
  it('renders with btn-secondary class', () => {
    render(<Button variant="secondary">Batal</Button>)
    expect(screen.getByRole('button')).toHaveClass('btn-secondary')
  })
  it('renders with btn-danger class', () => {
    render(<Button variant="danger">Hapus</Button>)
    expect(screen.getByRole('button')).toHaveClass('btn-danger')
  })
  it('renders with btn-ghost class', () => {
    render(<Button variant="ghost">Lanjut</Button>)
    expect(screen.getByRole('button')).toHaveClass('btn-ghost')
  })
  it('calls onClick when clicked', () => {
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Klik</Button>)
    fireEvent.click(screen.getByRole('button'))
    expect(onClick).toHaveBeenCalledOnce()
  })
  it('does not call onClick when disabled', () => {
    const onClick = vi.fn()
    render(<Button disabled onClick={onClick}>Klik</Button>)
    fireEvent.click(screen.getByRole('button'))
    expect(onClick).not.toHaveBeenCalled()
  })
  it('shows aria-busy and is disabled when loading', () => {
    render(<Button loading>Kirim</Button>)
    const btn = screen.getByRole('button')
    expect(btn).toHaveAttribute('aria-busy', 'true')
    expect(btn).toBeDisabled()
  })
  it('shows disabledReason as title', () => {
    render(<Button disabled disabledReason="Pilih bintang dulu">Kirim</Button>)
    expect(screen.getByRole('button')).toHaveAttribute('title', 'Pilih bintang dulu')
  })
  it('sets aria-disabled when disabled', () => {
    render(<Button disabled>Off</Button>)
    expect(screen.getByRole('button')).toHaveAttribute('aria-disabled', 'true')
  })
  it('appends ellipsis to string children when loading', () => {
    render(<Button loading>Kirim</Button>)
    expect(screen.getByRole('button')).toHaveTextContent('Kirim…')
  })
  it('renders a flat bar indicator (not spinner) when loading', () => {
    const { container } = render(<Button loading>Kirim</Button>)
    const indicator = container.querySelector('span[aria-hidden="true"]')
    expect(indicator).not.toBeNull()
  })
  it('does not append ellipsis to non-string children when loading', () => {
    render(
      <Button loading>
        <span>Submit</span>
      </Button>
    )
    const btn = screen.getByRole('button')
    expect(btn).toHaveTextContent('Submit')
    expect(btn).not.toHaveTextContent('Submit…')
  })
  it('does not show disabledReason title when not disabled', () => {
    render(<Button disabledReason="Pilih bintang dulu">Kirim</Button>)
    expect(screen.getByRole('button')).not.toHaveAttribute('title')
  })
  it('does not call onClick when loading', () => {
    const onClick = vi.fn()
    render(<Button loading onClick={onClick}>Kirim</Button>)
    fireEvent.click(screen.getByRole('button'))
    expect(onClick).not.toHaveBeenCalled()
  })
  it('forwards ref to the button element', () => {
    const ref = createRef<HTMLButtonElement>()
    render(<Button ref={ref}>Klik</Button>)
    expect(ref.current).toBeInstanceOf(HTMLButtonElement)
    expect(ref.current).toBe(screen.getByRole('button'))
  })
  it('merges custom className with the variant class', () => {
    render(<Button className="custom-class">Klik</Button>)
    const btn = screen.getByRole('button')
    expect(btn).toHaveClass('btn-primary')
    expect(btn).toHaveClass('custom-class')
  })
})
