'use client'

import { forwardRef, useId, useState } from 'react'
import { AlertCircle } from 'lucide-react'

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string
  error?: string
  hint?: string
}

const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, hint, id, maxLength, onChange, value, defaultValue, className = '', rows = 4, ...props }, ref) => {
    const generatedId = useId()
    const textareaId = id ?? generatedId
    const errorId = `${textareaId}-error`
    const hintId = `${textareaId}-hint`
    const [charCount, setCharCount] = useState<number>(() => {
      if (typeof value === 'string') return value.length
      if (typeof defaultValue === 'string') return defaultValue.length
      return 0
    })
    const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      setCharCount(e.target.value.length)
      onChange?.(e)
    }
    const textareaStyle: React.CSSProperties = {
      resize: 'vertical',
      minHeight: 'var(--space-9)',
      ...(maxLength !== undefined ? { paddingBottom: 'var(--space-6)' } : {}),
      ...(error ? { borderColor: 'var(--danger)' } : {}),
    }
    const describedBy = [error ? errorId : null, hint && !error ? hintId : null]
      .filter(Boolean).join(' ') || undefined
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
        <label htmlFor={textareaId} style={{ fontFamily: 'var(--font-body)', fontSize: 'var(--text-sm)', fontWeight: 600, color: 'var(--ink)' }}>
          {label}
        </label>
        <div style={{ position: 'relative' }}>
          <textarea
            ref={ref}
            id={textareaId}
            className={`input-base focus-ring ${className}`.trim()}
            style={textareaStyle}
            maxLength={maxLength}
            onChange={handleChange}
            value={value}
            defaultValue={defaultValue}
            rows={rows}
            aria-invalid={Boolean(error)}
            aria-describedby={describedBy}
            {...props}
          />
          {maxLength !== undefined && (
            <span aria-live="polite" style={{ position: 'absolute', bottom: 'var(--space-2)', right: 'var(--space-3)', fontSize: 'var(--text-xs)', color: charCount >= maxLength ? 'var(--danger)' : 'var(--ink-3)', pointerEvents: 'none' }}>
              {charCount} / {maxLength}
            </span>
          )}
        </div>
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
Textarea.displayName = 'Textarea'
export default Textarea
export type { TextareaProps }
