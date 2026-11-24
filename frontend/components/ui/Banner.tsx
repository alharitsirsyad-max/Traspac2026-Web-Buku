'use client'

import React from 'react'
import { Info, CheckCircle, AlertTriangle, XCircle, X } from 'lucide-react'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type BannerVariant = 'info' | 'success' | 'error' | 'warning'

interface BannerProps {
  /** Visual variant controlling icon and background tint. */
  variant: BannerVariant
  /** Text content shown inside the banner. */
  children: React.ReactNode
  /** Optional action button rendered on the right side. */
  action?: React.ReactNode
  /** When provided, a close (X) button is rendered and calls this handler. */
  onClose?: () => void
  /** Extra class names passed to the root element. */
  className?: string
}

// ---------------------------------------------------------------------------
// Style maps — all visual values from CSS variables
// ---------------------------------------------------------------------------

/** Lucide icon component per variant. */
const VARIANT_ICON: Readonly<Record<BannerVariant, typeof Info>> = {
  info: Info,
  success: CheckCircle,
  error: XCircle,
  warning: AlertTriangle,
}

/** Background tint CSS variable per variant. */
const VARIANT_TINT: Readonly<Record<BannerVariant, string>> = {
  info: 'var(--link-tint)',
  success: 'var(--success-tint)',
  error: 'var(--danger-tint)',
  warning: 'var(--warning-tint)',
}

/** Foreground/accent color CSS variable per variant (icon color). */
const VARIANT_COLOR: Readonly<Record<BannerVariant, string>> = {
  info: 'var(--link)',
  success: 'var(--success)',
  error: 'var(--danger)',
  warning: 'var(--warning)',
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

function Banner({
  variant,
  children,
  action,
  onClose,
  className = '',
}: BannerProps): React.ReactElement {
  const Icon = VARIANT_ICON[variant]
  const tint = VARIANT_TINT[variant]
  const color = VARIANT_COLOR[variant]

  // --- Styles ----------------------------------------------------------
  const bannerStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--space-3)',
    width: '100%',
    backgroundColor: tint,
    color: 'var(--ink)',
    borderWidth: '2px',
    borderStyle: 'solid',
    borderColor: 'var(--ink)',
    borderRadius: 'var(--radius-sm)',
    padding: 'var(--space-4)',
  }

  const contentStyle: React.CSSProperties = {
    flex: 1,
    fontFamily: 'var(--font-body)',
    fontSize: 'var(--text-sm)',
    lineHeight: 1.4,
  }

  const actionStyle: React.CSSProperties = {
    flexShrink: 0,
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

  // --- Accessibility role --------------------------------------------------
  // Error and warning banners are live regions that announce themselves
  // to screen readers. Info and success use the default polite region.
  const ariaRole =
    variant === 'error' || variant === 'warning' ? ('alert' as const) : undefined

  return (
    <div className={className} style={bannerStyle} role={ariaRole}>
      <Icon
        size={20}
        strokeWidth={2}
        aria-hidden="true"
        style={{ color, flexShrink: 0 }}
      />
      <span style={contentStyle}>{children}</span>
      {action != null && <span style={actionStyle}>{action}</span>}
      {onClose != null && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup"
          style={closeButtonStyle}
        >
          <X size={18} strokeWidth={2} aria-hidden="true" />
        </button>
      )}
    </div>
  )
}

export default Banner
export type { BannerProps, BannerVariant }
