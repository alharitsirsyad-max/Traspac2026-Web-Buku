import { describe, it, expect } from 'vitest'
import { createRef } from 'react'
import { render, screen } from '@testing-library/react'
import Input from '@/components/ui/Input'

describe('Input', () => {
  it('renders label linked to input', () => {
    render(<Input label="Email" />)
    expect(screen.getByLabelText('Email')).toBeInTheDocument()
  })

  it('label is always visible above field (not just placeholder)', () => {
    render(<Input label="Email" placeholder="Masukkan email" />)
    const label = screen.getByText('Email')
    expect(label.tagName).toBe('LABEL')
    expect(label).toBeVisible()
  })

  it('shows error alert with text when error provided', () => {
    render(<Input label="Email" error="Email tidak valid" />)
    expect(screen.getByRole('alert')).toHaveTextContent('Email tidak valid')
  })

  it('renders AlertCircle icon inside error message', () => {
    render(<Input label="Email" error="Email tidak valid" />)
    const alert = screen.getByRole('alert')
    // AlertCircle from lucide-react renders as an inline SVG
    expect(alert.querySelector('svg')).toBeInTheDocument()
  })

  it('sets aria-invalid when error provided', () => {
    render(<Input label="Email" error="Error" />)
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true')
  })

  it('does not set aria-invalid when no error', () => {
    render(<Input label="Email" />)
    expect(screen.getByLabelText('Email')).not.toHaveAttribute('aria-invalid', 'true')
  })

  it('links aria-describedby to error element when error is present', () => {
    render(<Input label="Email" error="Email wajib diisi" />)
    const input = screen.getByLabelText('Email')
    const describedBy = input.getAttribute('aria-describedby')
    expect(describedBy).toBeTruthy()
    const errorElement = document.getElementById(describedBy!)
    expect(errorElement).not.toBeNull()
    expect(errorElement).toHaveTextContent('Email wajib diisi')
  })

  it('links aria-describedby to hint element when hint is present and no error', () => {
    render(<Input label="Email" hint="Gunakan email aktif" />)
    const input = screen.getByLabelText('Email')
    const describedBy = input.getAttribute('aria-describedby')
    expect(describedBy).toBeTruthy()
    const hintElement = document.getElementById(describedBy!)
    expect(hintElement).not.toBeNull()
    expect(hintElement).toHaveTextContent('Gunakan email aktif')
  })

  it('does not set aria-describedby when neither error nor hint', () => {
    render(<Input label="Email" />)
    const input = screen.getByLabelText('Email')
    expect(input).not.toHaveAttribute('aria-describedby')
  })

  it('shows hint when no error', () => {
    render(<Input label="Email" hint="Gunakan email aktif" />)
    expect(screen.getByText('Gunakan email aktif')).toBeInTheDocument()
  })

  it('hides hint when error present', () => {
    render(<Input label="Email" error="Ada error" hint="Hint" />)
    expect(screen.queryByText('Hint')).not.toBeInTheDocument()
  })

  it('passes through disabled prop', () => {
    render(<Input label="Email" disabled />)
    expect(screen.getByLabelText('Email')).toBeDisabled()
  })

  it('forwards ref to input element', () => {
    const ref = createRef<HTMLInputElement>()
    render(<Input ref={ref} label="Email" />)
    expect(ref.current).toBeInstanceOf(HTMLInputElement)
    expect(ref.current).toBe(screen.getByLabelText('Email'))
  })

  it('applies input-base and focus-ring classes', () => {
    render(<Input label="Email" />)
    const input = screen.getByLabelText('Email')
    expect(input.className).toContain('input-base')
    expect(input.className).toContain('focus-ring')
  })
})
