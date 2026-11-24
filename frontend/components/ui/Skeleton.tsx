import React from 'react'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type SkeletonShape = 'text' | 'rect' | 'circle'

interface SkeletonProps {
  /** Content shape the placeholder mimics. Defaults to 'text'. */
  shape?: SkeletonShape
  /** Block width — number becomes px, string used as-is. */
  width?: string | number
  /** Block height — number becomes px, string used as-is. */
  height?: string | number
  /** Number of text lines (only meaningful when shape='text'). */
  lines?: number
  /** Override border-radius. Defaults per shape. */
  radius?: string
  /** Extra class names on the root element. */
  className?: string
}

// ---------------------------------------------------------------------------
// Shape defaults — every value is a CSS variable (DESIGN.md §15)
// ---------------------------------------------------------------------------

/** Default radius per shape. */
const SHAPE_RADIUS: Readonly<Record<SkeletonShape, string>> = {
  text: 'var(--radius-xs)',
  rect: 'var(--radius-md)',
  circle: 'var(--radius-round)',
}

/** Default height per shape. */
const SHAPE_HEIGHT: Readonly<Record<SkeletonShape, string>> = {
  text: 'var(--text-base)',
  rect: 'var(--space-7)',
  circle: 'var(--space-7)',
}

/** Default width per shape. */
const SHAPE_WIDTH: Readonly<Record<SkeletonShape, string>> = {
  text: '100%',
  rect: '100%',
  circle: 'var(--space-7)',
}

/** Gap between stacked text lines. */
const LINE_GAP = 'var(--space-2)'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Convert a width/height prop to a CSS size string. */
function toCssSize(
  value: string | number | undefined,
  fallback: string,
): string {
  if (value == null) return fallback
  if (typeof value === 'number') return `${value}px`
  return value
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

function Skeleton({
  shape = 'text',
  width,
  height,
  lines = 1,
  radius,
  className = '',
}: SkeletonProps): React.ReactElement {
  const resolvedRadius = radius ?? SHAPE_RADIUS[shape]
  const resolvedWidth = toCssSize(width, SHAPE_WIDTH[shape])
  const resolvedHeight = toCssSize(height, SHAPE_HEIGHT[shape])

  const blockStyle: React.CSSProperties = {
    backgroundColor: 'var(--sunken)',
    borderRadius: resolvedRadius,
    width: resolvedWidth,
    height: resolvedHeight,
  }

  // Single block — rect, circle, or text with a single line
  if (shape !== 'text' || lines <= 1) {
    return (
      <div
        className={`skeleton ${className}`.trim()}
        aria-hidden="true"
        style={blockStyle}
      />
    )
  }

  // Multiple text lines stacked with a gap
  return (
    <div
      className={className}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: LINE_GAP,
      }}
    >
      {Array.from({ length: lines }, (_, i) => (
        <div
          key={i}
          className="skeleton"
          aria-hidden="true"
          style={blockStyle}
        />
      ))}
    </div>
  )
}

export default Skeleton
export type { SkeletonProps, SkeletonShape }
