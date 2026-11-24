'use client'

import { forwardRef } from 'react'

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost'

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  loading?: boolean
  disabledReason?: string
}

const variantClass: Record<ButtonVariant, string> = {
  primary: 'btn-primary',
  secondary: 'btn-secondary',
  danger: 'btn-danger',
  ghost: 'btn-ghost',
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', loading = false, disabledReason, disabled, children, className = '', ...props }, ref) => {
    const isDisabled = disabled || loading
    const cls = [variantClass[variant], className].filter(Boolean).join(' ')
    return (
      <button
        ref={ref}
        className={cls}
        disabled={isDisabled}
        title={isDisabled && disabledReason ? disabledReason : undefined}
        aria-disabled={isDisabled}
        aria-busy={loading}
        {...props}
      >
        {loading ? (
          <>
            <span aria-hidden="true" className="btn-loading-bar" />
            {typeof children === 'string' ? `${children}…` : children}
          </>
        ) : (
          children
        )}
      </button>
    )
  }
)
Button.displayName = 'Button'
export default Button
export type { ButtonProps, ButtonVariant }
