'use client'

import { Star } from 'lucide-react'
import type { CSSProperties } from 'react'

/**
 * StarRating — Bintang penilaian (DESIGN.md §4.3).
 *
 * Dua mode:
 * - Form (onChange disediakan & readOnly !== true): 5 tombol bintang
 *   dalam radio-group, ukuran 36px, target sentuh min 44px, navigasi
 *   keyboard panah kiri/kanan.
 * - Readonly (tidak ada onChange atau readOnly=true): tampilan bintang
 *   statis 18px tanpa interaksi.
 *
 * Semua nilai visual berasal dari token CSS (var(--primary), var(--surface),
 * var(--ink), var(--space-*)) — tidak ada nilai mentah.
 */
interface StarRatingProps {
  /** Rating saat ini 0–5 (0 = belum menilai). */
  value: number
  /** Jika disediakan → mode form (interaktif); jika tidak → readonly. */
  onChange?: (value: number) => void
  /** Ukuran bintang. 'form' = 36px, 'display' = 18px. Auto-deteksi dari onChange. */
  size?: 'form' | 'display'
  /** Override readonly eksplisit (memaksa mode tampilan meski onChange ada). */
  readOnly?: boolean
  className?: string
}

const TOTAL_STARS = 5
const FORM_STAR = 36
const DISPLAY_STAR = 18
const TOUCH_TARGET = 44

/** Batasi rating ke rentang valid 1–5. */
const clampRating = (n: number): number => Math.max(1, Math.min(TOTAL_STARS, n))

export default function StarRating({
  value,
  onChange,
  size,
  readOnly,
  className,
}: StarRatingProps) {
  const interactive = onChange !== undefined && readOnly !== true
  const effectiveSize = size ?? (interactive ? 'form' : 'display')
  const starSize = effectiveSize === 'form' ? FORM_STAR : DISPLAY_STAR

  const renderStar = (star: number) => {
    const filled = star <= value
    return (
      <Star
        size={starSize}
        fill={filled ? 'var(--primary)' : 'var(--surface)'}
        stroke="var(--ink)"
        strokeWidth={2}
        aria-hidden="true"
        style={{ display: 'block', flexShrink: 0 }}
      />
    )
  }

  // Readonly: tampilkan bintang statis tanpa elemen interaktif.
  if (!interactive) {
    return (
      <div
        className={className}
        role="img"
        aria-label={`Penilaian ${value} dari ${TOTAL_STARS} bintang`}
        style={{ display: 'inline-flex', gap: 'var(--space-1)', alignItems: 'center' }}
      >
        {Array.from({ length: TOTAL_STARS }, (_, i) => (
          <span key={i + 1} style={{ display: 'inline-flex' }}>
            {renderStar(i + 1)}
          </span>
        ))}
      </div>
    )
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!onChange) return
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      onChange(clampRating(value + 1))
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      onChange(clampRating(value - 1))
    }
  }

  return (
    <div
      className={className}
      role="radiogroup"
      aria-label="Penilaian bintang"
      onKeyDown={handleKeyDown}
      style={{ display: 'inline-flex', gap: 'var(--space-1)', alignItems: 'center' }}
    >
      {Array.from({ length: TOTAL_STARS }, (_, i) => {
        const star = i + 1
        const checked = star === value
        // Roving tabindex: bintang terpilih (atau bintang 1 jika belum ada
        // rating) menjadi titik masuk tab; sisanya keluar dari urutan tab.
        const isTabStop = checked || (value < 1 && star === 1)
        return (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={checked}
            aria-label={`${star} dari ${TOTAL_STARS} bintang`}
            tabIndex={isTabStop ? 0 : -1}
            onClick={() => onChange?.(star)}
            style={
              {
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                minWidth: TOUCH_TARGET,
                minHeight: TOUCH_TARGET,
                padding: 'var(--space-1)',
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
              } as CSSProperties
            }
          >
            {renderStar(star)}
          </button>
        )
      })}
    </div>
  )
}

export type { StarRatingProps }
