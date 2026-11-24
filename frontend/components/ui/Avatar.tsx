'use client'

import { useState } from 'react'
import { User } from 'lucide-react'
import { getSpineColor } from '@/lib/genres'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface AvatarProps {
  /** Avatar image URL. When provided and loads successfully, renders an <img>. */
  src?: string | null
  /** Display name — used for alt text and fallback initials. */
  name: string
  /** User id — hashed deterministically to pick a spine color for the fallback. */
  userId?: string
  /** Pixel size: 32, 48, or 96. Defaults to 48. */
  size?: 32 | 48 | 96
  /** When true, show a flat silhouette icon instead of a photo or initials. */
  isAnonymous?: boolean
  /** Extra class names passed to the root element. */
  className?: string
}

// ---------------------------------------------------------------------------
// Style maps — all visual values come from CSS variables
// ---------------------------------------------------------------------------

/** Maps the three pixel sizes to the equivalent spacing token. */
const SIZE_CSS_VAR: Readonly<Record<32 | 48 | 96, string>> = {
  32: 'var(--space-6)',
  48: 'var(--space-7)',
  96: 'var(--space-9)',
}

/** Font size for the fallback initial, proportional to avatar size. */
const FONT_SIZE_CSS_VAR: Readonly<Record<32 | 48 | 96, string>> = {
  32: 'var(--text-sm)',
  48: 'var(--text-lg)',
  96: 'var(--text-3xl)',
}

/** Lucide icon pixel size (component prop, not a CSS value). */
const ICON_SIZE: Readonly<Record<32 | 48 | 96, number>> = {
  32: 16,
  48: 24,
  96: 48,
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Hash a user id string to a non-negative integer for deterministic spine
 * color selection via getSpineColor.
 */
function hashUserIdToNumber(userId: string): number {
  let hash = 0
  for (let i = 0; i < userId.length; i++) {
    hash = (hash * 31 + userId.charCodeAt(i)) | 0
  }
  return Math.abs(hash)
}

/** Pick the spine color name for the fallback background. */
function getAvatarSpineColor(userId: string | undefined): string {
  if (userId == null) return 'abu'
  return getSpineColor(hashUserIdToNumber(userId))
}

/** Extract the uppercase first letter of a name, or '?' when empty. */
function getInitial(name: string): string {
  return name.charAt(0).toUpperCase() || '?'
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

function Avatar({
  src = null,
  name,
  userId,
  size = 48,
  isAnonymous = false,
  className = '',
}: AvatarProps): React.ReactElement {
  const [imgError, setImgError] = useState(false)

  const sizeVar = SIZE_CSS_VAR[size]
  const fontSizeVar = FONT_SIZE_CSS_VAR[size]
  const iconSize = ICON_SIZE[size]

  const baseStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: sizeVar,
    height: sizeVar,
    borderWidth: '2px',
    borderStyle: 'solid',
    borderColor: 'var(--ink)',
    borderRadius: 'var(--radius-round)',
    overflow: 'hidden',
    flexShrink: 0,
  }

  // --- Anonymous: flat silhouette on neutral background -----------------
  if (isAnonymous) {
    return (
      <div
        className={className}
        role="img"
        aria-label="Pengguna anonim"
        style={{
          ...baseStyle,
          backgroundColor: 'var(--sunken)',
        }}
      >
        <User
          size={iconSize}
          strokeWidth={2}
          aria-hidden="true"
          style={{ color: 'var(--ink-2)' }}
        />
      </div>
    )
  }

  // --- Image provided and not yet errored -------------------------------
  if (src != null && !imgError) {
    return (
      <div className={className} style={baseStyle}>
        <img
          src={src}
          alt={name}
          onError={() => setImgError(true)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
          }}
        />
      </div>
    )
  }

  // --- Fallback: initial on deterministic spine color ------------------
  const spineColorName = getAvatarSpineColor(userId)

  return (
    <div
      className={className}
      role="img"
      aria-label={name}
      style={{
        ...baseStyle,
        backgroundColor: `var(--spine-${spineColorName})`,
        color: 'var(--white)',
        fontFamily: 'var(--font-display)',
        fontSize: fontSizeVar,
        fontWeight: 700,
        textTransform: 'uppercase',
      }}
    >
      {getInitial(name)}
    </div>
  )
}

export default Avatar
export type { AvatarProps }
