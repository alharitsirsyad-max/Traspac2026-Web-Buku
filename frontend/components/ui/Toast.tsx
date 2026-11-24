'use client'

import { useEffect } from 'react'
import { Info, CheckCircle, AlertTriangle, XCircle, X } from 'lucide-react'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type ToastVariant = 'info' | 'success' | 'error' | 'warning'

interface ToastProps {
  /** Message text shown inside the toast. */
  message: string
  /** Visual variant controlling icon and background tint. Defaults to 'info'. */
  variant?: ToastVariant
  /** Called when the toast is dismissed (close button or auto-dismiss). */
  onClose: () => void
}

// ---------------------------------------------------------------------------
// Style maps — all visual values from CSS variables
// ---------------------------------------------------------------------------

/** Lucide icon component per variant. */
const VARIANT_ICON: Readonly<Record<ToastVariant, typeof Info>> = {
  info: Info,
  success: CheckCircle,
  error: XCircle,
  warning: AlertTriangle,
}

/** Background tint CSS variable per variant. */
const VARIANT_TINT: Readonly<Record<ToastVariant, string>> = {
  info: 'var(--link-tint)',
  success: 'var(--success-tint)',
  error: 'var(--danger-tint)',
  warning: 'var(--warning-tint)',
}

/** Foreground/accent color CSS variable per variant. */
const VARIANT_COLOR: Readonly<Record<ToastVariant, string>> = {
  info: 'var(--link)',
  success: 'var(--success)',
  error: 'var(--danger)',
  warning: 'var(--warning)',
}

/** Auto-dismiss duration in milliseconds. */
const AUTO_DISMISS_MS = 4000

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

function Toast({
  message,
  variant = 'info',
  onClose,
}: ToastProps): React.ReactElement {
  const Icon = VARIANT_ICON[variant]
  const tint = VARIANT_TINT[variant]
  const color = VARIANT_COLOR[variant]

  // --- Auto-dismiss timer ---------------------------------------------
  useEffect(() => {
    const timer = setTimeout(onClose, AUTO_DISMISS_MS)
    return () => clearTimeout(timer)
  }, [onClose])

  // --- Styles ----------------------------------------------------------
  const toastStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'flex-start',
    gap: 'var(--space-3)',
    width: 'min(calc(100vw - 2 * var(--space-5)), 360px)',
    backgroundColor: tint,
    color: 'var(--ink)',
    borderWidth: '2px',
    borderStyle: 'solid',
    borderColor: 'var(--ink)',
    borderRadius: 'var(--radius-sm)',
    boxShadow: 'var(--shadow-sm)',
    padding: 'var(--space-4)',
  }

  const messageStyle: React.CSSProperties = {
    flex: 1,
    fontFamily: 'var(--font-body)',
    fontSize: 'var(--text-sm)',
    lineHeight: 1.4,
  }

  const closeButtonStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    width: '24px',
    height: '24px',
    padding: 0,
    background: 'transparent',
    color: 'var(--ink)',
    border: 'none',
    cursor: 'pointer',
  }

  return (
    <div role="status" style={toastStyle}>
      <Icon
        size={20}
        strokeWidth={2}
        aria-hidden="true"
        style={{ color, flexShrink: 0, marginTop: '1px' }}
      />
      <span style={messageStyle}>{message}</span>
      <button
        type="button"
        onClick={onClose}
        aria-label="Tutup"
        style={closeButtonStyle}
      >
        <X size={18} strokeWidth={2} aria-hidden="true" />
      </button>
    </div>
  )
}

export default Toast
export type { ToastProps, ToastVariant }
