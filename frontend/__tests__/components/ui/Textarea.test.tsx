/**
 * Textarea-specific tests — focuses on unique Textarea behaviours
 * (character counter, controlled value, rows).
 * Cross-cutting tests (label, error, hint, disabled) live in Input.test.tsx.
 */
import { describe, it, expect, vi } from 'vitest'
import { createRef } from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import Textarea from '@/components/ui/Textarea'

describe('Textarea — character counter', () => {
  it('shows counter starting at 0 when no value is provided', () => {
    render(<Textarea label="Summary" maxLength={500} />)
    expect(screen.getByText('0 / 500')).toBeInTheDocument()
  })

  it('shows correct count for controlled value', () => {
    render(<Textarea label="Summary" value="Hello" onChange={vi.fn()} maxLength={2000} />)
    expect(screen.getByText('5 / 2000')).toBeInTheDocument()
  })

  it('updates counter on uncontrolled change', () => {
    render(<Textarea label="Bio" maxLength={500} />)
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Halo dunia' } })
    expect(screen.getByText('10 / 500')).toBeInTheDocument()
  })

  it('does not render counter when maxLength is not provided', () => {
    render(<Textarea label="Notes" value="hello" onChange={vi.fn()} />)
    expect(screen.queryByText(/\/ \d+/)).not.toBeInTheDocument()
  })

  it('counter uses danger color when charCount reaches maxLength', () => {
    const value = 'a'.repeat(1000)
    render(<Textarea label="Bio" value={value} onChange={vi.fn()} maxLength={1000} />)
    expect(screen.getByText('1000 / 1000')).toHaveStyle({ color: 'var(--danger)' })
  })

  it('counter uses ink-3 color when usage is below maxLength', () => {
    const value = 'a'.repeat(500)
    render(<Textarea label="Bio" value={value} onChange={vi.fn()} maxLength={1000} />)
    expect(screen.getByText('500 / 1000')).toHaveStyle({ color: 'var(--ink-3)' })
  })

  it('counter uses danger color when charCount exceeds maxLength', () => {
    const value = 'a'.repeat(1001)
    render(<Textarea label="Bio" value={value} onChange={vi.fn()} maxLength={1000} />)
    expect(screen.getByText('1001 / 1000')).toHaveStyle({ color: 'var(--danger)' })
  })

  it('counter has aria-live="polite"', () => {
    render(<Textarea label="Bio" maxLength={500} />)
    expect(screen.getByText('0 / 500')).toHaveAttribute('aria-live', 'polite')
  })

  it('renders counter and error simultaneously', () => {
    render(
      <Textarea
        label="Bio"
        value="hello"
        onChange={vi.fn()}
        maxLength={100}
        error="Something went wrong"
      />,
    )
    expect(screen.getByText('Something went wrong')).toBeInTheDocument()
    expect(screen.getByText('5 / 100')).toBeInTheDocument()
  })
})

describe('Textarea — label and error', () => {
  it('renders label linked to textarea', () => {
    render(<Textarea label="Pesan" />)
    expect(screen.getByLabelText('Pesan')).toBeInTheDocument()
  })

  it('shows error alert with text when error provided', () => {
    render(<Textarea label="Pesan" error="Wajib diisi" />)
    expect(screen.getByRole('alert')).toHaveTextContent('Wajib diisi')
  })

  it('renders AlertCircle icon inside error message', () => {
    render(<Textarea label="Pesan" error="Wajib diisi" />)
    const alert = screen.getByRole('alert')
    expect(alert.querySelector('svg')).toBeInTheDocument()
  })

  it('sets aria-invalid when error provided', () => {
    render(<Textarea label="Pesan" error="Error" />)
    expect(screen.getByLabelText('Pesan')).toHaveAttribute('aria-invalid', 'true')
  })

  it('shows hint when no error', () => {
    render(<Textarea label="Pesan" hint="Tulis pesan singkat" />)
    expect(screen.getByText('Tulis pesan singkat')).toBeInTheDocument()
  })

  it('hides hint when error present', () => {
    render(<Textarea label="Pesan" error="Ada error" hint="Hint" />)
    expect(screen.queryByText('Hint')).not.toBeInTheDocument()
  })
})

describe('Textarea — rows', () => {
  it('uses default 4 rows when rows prop is not provided', () => {
    render(<Textarea label="Bio" />)
    expect(screen.getByRole('textbox')).toHaveAttribute('rows', '4')
  })

  it('uses custom rows value when provided', () => {
    render(<Textarea label="Bio" rows={8} />)
    expect(screen.getByRole('textbox')).toHaveAttribute('rows', '8')
  })
})

describe('Textarea — required', () => {
  it('shows required indicator visually when required prop is true', () => {
    render(<Textarea label="Bio" required />)
    // Required asterisk is not in this component — just verify required attr on textarea
    expect(screen.getByRole('textbox')).toBeRequired()
  })
})

describe('Textarea — forwardRef', () => {
  it('forwards ref to textarea element', () => {
    const ref = createRef<HTMLTextAreaElement>()
    render(<Textarea ref={ref} label="Bio" />)
    expect(ref.current).toBeInstanceOf(HTMLTextAreaElement)
    expect(ref.current).toBe(screen.getByRole('textbox'))
  })
})
