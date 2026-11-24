'use client'

import { useState, useEffect, useCallback } from 'react'
import { Book } from 'lucide-react'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/**
 * Predefined mascot slot names from DESIGN.md §14.
 */
type MascotSlotName =
  | 'mascot-logo'
  | 'mascot-empty'
  | 'mascot-blocked'
  | 'mascot-404'
  | 'mascot-success'
  | 'mascot-login'

interface MascotSlotProps {
  /** Slot name — determines size and responsive behavior. */
  name: MascotSlotName
  /** Extra class names passed to the root element. */
  className?: string
}

// ---------------------------------------------------------------------------
// Internal types
// ---------------------------------------------------------------------------

/**
 * Image loading cascade: try .svg first, then .png, then fall back.
 */
type LoadState = 'loading-svg' | 'loading-png' | 'fallback'

interface SlotConfig {
  /** Desktop width as a CSS variable / calc expression. */
  width: string
  /** Desktop height as a CSS variable / calc expression. */
  height: string
  /** When true, the slot is hidden on mobile (CSS class .mascot-hidden-mobile). */
  hiddenOnMobile: boolean
  /** When true, mobile size is 120px instead of desktop size (CSS class .mascot-mobile-120). */
  mobileSm: boolean
  /** Alt text for the img and aria-label for the fallback. */
  altText: string
  /** Optional text rendered alongside the fallback Book icon. */
  fallbackText?: string
}

// ---------------------------------------------------------------------------
// Slot configuration — all visual values from CSS variables (DESIGN.md §14)
// ---------------------------------------------------------------------------
//
// Pixel → CSS variable mapping:
//   40  px = calc(var(--space-2) * 5)     (8 × 5)
//   96  px = var(--space-9)               (exact token)
//   120 px = calc(var(--space-5) * 5)     (24 × 5) — mobile size for mascot-empty
//   160 px = calc(var(--space-6) * 5)     (32 × 5)
//   200 px = calc(var(--space-2) * 25)    (8 × 25)
//   240 px = calc(var(--space-7) * 5)     (48 × 5)

const SLOT_CONFIG: Readonly<Record<MascotSlotName, SlotConfig>> = {
  'mascot-logo': {
    width: 'calc(var(--space-2) * 5)',
    height: 'calc(var(--space-2) * 5)',
    hiddenOnMobile: true,
    mobileSm: false,
    altText: 'Logo Buku',
  },
  'mascot-empty': {
    width: 'calc(var(--space-6) * 5)',
    height: 'calc(var(--space-6) * 5)',
    hiddenOnMobile: false,
    mobileSm: true,
    altText: 'Belum ada cerita',
    fallbackText: 'Belum ada cerita',
  },
  'mascot-blocked': {
    width: 'calc(var(--space-6) * 5)',
    height: 'calc(var(--space-6) * 5)',
    hiddenOnMobile: false,
    mobileSm: false,
    altText: 'Akun diblokir',
  },
  'mascot-404': {
    width: 'calc(var(--space-2) * 25)',
    height: 'calc(var(--space-2) * 25)',
    hiddenOnMobile: false,
    mobileSm: false,
    altText: 'Halaman tidak ditemukan',
  },
  'mascot-success': {
    width: 'var(--space-9)',
    height: 'var(--space-9)',
    hiddenOnMobile: false,
    mobileSm: false,
    altText: 'Berhasil',
  },
  'mascot-login': {
    width: 'calc(var(--space-7) * 5)',
    height: 'calc(var(--space-7) * 5)',
    hiddenOnMobile: true,
    mobileSm: false,
    altText: 'Maskot login',
  },
}

/**
 * Lucide icon pixel size for the fallback Book icon.
 * These are component props (not CSS values), sized to roughly half the slot.
 */
const FALLBACK_ICON_SIZE: Readonly<Record<MascotSlotName, number>> = {
  'mascot-logo': 20,
  'mascot-empty': 64,
  'mascot-blocked': 64,
  'mascot-404': 80,
  'mascot-success': 48,
  'mascot-login': 96,
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

function MascotSlot({
  name,
  className = '',
}: MascotSlotProps): React.ReactElement {
  const [loadState, setLoadState] = useState<LoadState>('loading-svg')

  // Reset cascade when the slot name changes
  useEffect(() => {
    setLoadState('loading-svg')
  }, [name])

  // Advance the cascade: svg → png → fallback
  const handleError = useCallback(() => {
    setLoadState((prev) => (prev === 'loading-svg' ? 'loading-png' : 'fallback'))
  }, [])

  const config = SLOT_CONFIG[name]
  const iconSize = FALLBACK_ICON_SIZE[name]

  // Build className with responsive utility classes
  const classNames = [className]
  if (config.hiddenOnMobile) classNames.push('mascot-hidden-mobile')
  if (config.mobileSm) classNames.push('mascot-mobile-120')
  const combinedClassName = classNames.filter(Boolean).join(' ')

  const baseStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: config.width,
    height: config.height,
    flexShrink: 0,
  }

  // --- Fallback: Book icon (+ optional text for mascot-empty) ------------
  if (loadState === 'fallback') {
    if (config.fallbackText != null) {
      return (
        <div
          className={combinedClassName}
          style={{ ...baseStyle, flexDirection: 'column', gap: 'var(--space-3)' }}
        >
          <Book
            size={iconSize}
            strokeWidth={2}
            aria-hidden="true"
            style={{ color: 'var(--ink-2)' }}
          />
          <span
            style={{
              fontFamily: 'var(--font-body)',
              fontSize: 'var(--text-sm)',
              color: 'var(--ink-2)',
            }}
          >
            {config.fallbackText}
          </span>
        </div>
      )
    }

    return (
      <div
        className={combinedClassName}
        role="img"
        aria-label={config.altText}
        style={baseStyle}
      >
        <Book
          size={iconSize}
          strokeWidth={2}
          aria-hidden="true"
          style={{ color: 'var(--ink-2)' }}
        />
      </div>
    )
  }

  // --- Image: SVG or PNG via cascade ------------------------------------
  const ext = loadState === 'loading-svg' ? 'svg' : 'png'

  return (
    <div className={combinedClassName} style={baseStyle}>
      <img
        key={ext}
        src={`/mascot/${name}.${ext}`}
        alt={config.altText}
        onError={handleError}
        style={{ width: '100%', height: '100%', objectFit: 'contain' }}
      />
    </div>
  )
}

export default MascotSlot
export type { MascotSlotName, MascotSlotProps }
