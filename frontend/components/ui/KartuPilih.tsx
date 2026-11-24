'use client'

import { Check } from 'lucide-react'

type KartuPilihMode = 'radio' | 'checkbox'

interface KartuPilihProps {
  label: string
  description?: string
  value: string
  checked: boolean
  onChange: (value: string) => void
  mode?: KartuPilihMode
  disabled?: boolean
  selectedVariant?: 'primary' | 'info'
  name?: string
}

export default function KartuPilih({
  label,
  description,
  value,
  checked,
  onChange,
  mode = 'radio',
  disabled = false,
  selectedVariant = 'primary',
  name,
}: KartuPilihProps) {
  const selectedBg = selectedVariant === 'info' ? 'var(--link-tint)' : 'var(--primary)'

  const handleClick = () => {
    if (!disabled) onChange(value)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!disabled && (e.key === ' ' || e.key === 'Enter')) {
      e.preventDefault()
      onChange(value)
    }
  }

  return (
    <div
      role={mode}
      aria-checked={checked}
      aria-disabled={disabled}
      tabIndex={disabled ? -1 : 0}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      data-value={value}
      className="focus-ring"
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: 'var(--space-3)',
        padding: 'var(--space-4)',
        width: '100%',
        background: checked ? selectedBg : 'var(--surface)',
        border: 'var(--border)',
        borderRadius: 'var(--radius-sm)',
        boxShadow: checked ? 'var(--shadow-sm)' : 'none',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.6 : 1,
        transition: 'background var(--dur-fast) var(--ease), box-shadow var(--dur-fast) var(--ease)',
        textAlign: 'left',
        userSelect: 'none',
      }}
    >
      <input
        type={mode}
        name={name}
        value={value}
        checked={checked}
        onChange={() => onChange(value)}
        disabled={disabled}
        tabIndex={-1}
        style={{ position: 'absolute', opacity: 0, pointerEvents: 'none', width: 0, height: 0 }}
        aria-hidden="true"
      />
      <span
        aria-hidden="true"
        style={{
          flexShrink: 0,
          width: '20px',
          height: '20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          border: 'var(--border)',
          borderRadius: mode === 'radio' ? '50%' : 'var(--radius-xs)',
          background: checked ? 'var(--ink)' : 'var(--surface)',
          color: 'var(--surface)',
          transition: 'background var(--dur-fast) var(--ease)',
        }}
      >
        {checked && <Check size={12} strokeWidth={3} />}
      </span>
      <span style={{ flex: 1 }}>
        <span style={{ display: 'block', fontFamily: 'var(--font-body)', fontSize: 'var(--text-base)', fontWeight: 600, color: 'var(--ink)' }}>
          {label}
        </span>
        {description && (
          <span style={{ display: 'block', fontFamily: 'var(--font-body)', fontSize: 'var(--text-sm)', color: 'var(--ink-2)', marginTop: 'var(--space-1)' }}>
            {description}
          </span>
        )}
      </span>
    </div>
  )
}

export type { KartuPilihProps, KartuPilihMode }
