'use client'

import React from 'react'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface ProgressBarProps {
  /** Current progress percentage (0–100). Values outside this range are clamped. */
  value: number
  /** Optional text label shown above the bar (e.g. "Mengunggah berkas…"). */
  label?: string
  /** Whether to show the percentage text. Defaults to true. */
  showPercentage?: boolean
  /** Extra class names on the root element. */
  className?: string
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Clamp a number to the inclusive [min, max] range. */
function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

// ---------------------------------------------------------------------------
// Style constants — every value is a CSS variable (DESIGN.md §15)
// prefers-reduced-motion is handled globally in globals.css:
//   @media (prefers-reduced-motion: reduce) { * { transition: none !important; } }
// so the width transition below is automatically disabled when reduced motion
// is preferred — the fill becomes instant.
// ---------------------------------------------------------------------------

/** Label row above the bar — label left, percentage right. */
const LABEL_ROW_STYLE: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  marginBottom: 'var(--space-1)',
  fontFamily: 'var(--font-body)',
  fontSize: 'var(--text-sm)',
  color: 'var(--ink)',
}

/** Track — sunken background, 2px ink border, xs radius, ~8px tall. */
const TRACK_STYLE: React.CSSProperties = {
  backgroundColor: 'var(--sunken)',
  borderWidth: '2px',
  borderStyle: 'solid',
  borderColor: 'var(--ink)',
  borderRadius: 'var(--radius-xs)',
  height: 'var(--space-2)',
  overflow: 'hidden',
}

/** Fill — primary background, full height, animated width. */
const FILL_STYLE_BASE: React.CSSProperties = {
  backgroundColor: 'var(--primary)',
  height: '100%',
  transition: 'width var(--dur-base) var(--ease)',
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

function ProgressBar({
  value,
  label,
  showPercentage = true,
  className = '',
}: ProgressBarProps): React.ReactElement {
  const clamped = clamp(value, 0, 100)

  return (
    <div className={className}>
      {(label != null || showPercentage) && (
        <div style={LABEL_ROW_STYLE}>
          {label != null && <span>{label}</span>}
          {showPercentage && (
            <span style={{ marginLeft: 'auto' }}>{`${clamped}%`}</span>
          )}
        </div>
      )}
      <div
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        style={TRACK_STYLE}
      >
        <div style={{ ...FILL_STYLE_BASE, width: `${clamped}%` }} />
      </div>
    </div>
  )
}

export default ProgressBar
export type { ProgressBarProps }
