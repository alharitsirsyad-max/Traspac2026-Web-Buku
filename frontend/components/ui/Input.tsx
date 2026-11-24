'use client'

import { forwardRef, useId } from 'react'
import { AlertCircle } from 'lucide-react'

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string
  error?: string
  hint?: string
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, id, className = '', ...props }, ref) => {
    const generatedId = useId()
    const inputId = id ?? generatedId
    const errorId = `${inputId}-error`
    const hintId = `${inputId}-hint`
    const inputStyle: React.CSSProperties = error ? { borderColor: 'var(--danger)' } : {}
    const describedBy = [error ? errorId : null, hint && !error ? hintId : null]
      .filter(Boolean).join(' ') || undefined
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
        <label htmlFor={inputId} style={{ fontFamily: 'var(--font-body)', fontSize: 'var(--text-sm)', fontWeight: 600, color: 'var(--ink)' }}>
          {label}
        </label>
        <input
          ref={ref}
          id={inputId}
          className={`input-base focus-ring ${className}`.trim()}
          style={inputStyle}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          {...props}
        />
        {hint && !error && (
          <span id={hintId} style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-3)' }}>{hint}</span>
        )}
        {error && (
          <span id={errorId} role="alert" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)', fontSize: 'var(--text-xs)', color: 'var(--danger)' }}>
            <AlertCircle size={14} aria-hidden="true" />
            {error}
          </span>
        )}
      </div>
    )
  }
)
Input.displayName = 'Input'
export default Input
export type { InputProps }
