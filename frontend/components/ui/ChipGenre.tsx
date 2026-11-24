'use client'

import { Check } from 'lucide-react'
import { getSpineColor } from '@/lib/genres'

interface ChipGenreProps {
  genreId: number
  label: string
  selected: boolean
  onToggle: (genreId: number) => void
  selectedCount: number
  maxSelections?: number
}

export default function ChipGenre({
  genreId,
  label,
  selected,
  onToggle,
  selectedCount,
  maxSelections = 5,
}: ChipGenreProps) {
  const spineName = getSpineColor(genreId)
  const isDisabled = !selected && selectedCount >= maxSelections

  const handleClick = () => {
    if (!isDisabled) onToggle(genreId)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isDisabled && (e.key === ' ' || e.key === 'Enter')) {
      e.preventDefault()
      onToggle(genreId)
    }
  }

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={selected}
      aria-disabled={isDisabled}
      disabled={isDisabled}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      title={isDisabled ? 'Maksimal 5 genre' : undefined}
      className="focus-ring"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 'var(--space-1)',
        padding: 'var(--space-1) var(--space-3)',
        background: selected
          ? `var(--spine-${spineName})`
          : `var(--tint-${spineName})`,
        border: 'var(--border)',
        borderRadius: 'var(--radius-pill)',
        fontFamily: 'var(--font-body)',
        fontSize: 'var(--text-sm)',
        fontWeight: 600,
        color: 'var(--ink)',
        cursor: isDisabled ? 'not-allowed' : 'pointer',
        opacity: isDisabled ? 0.5 : 1,
        transition: 'background var(--dur-fast) var(--ease)',
        userSelect: 'none',
        whiteSpace: 'nowrap',
      }}
    >
      {selected && <Check size={12} strokeWidth={3} aria-hidden="true" />}
      {label}
    </button>
  )
}

export type { ChipGenreProps }
