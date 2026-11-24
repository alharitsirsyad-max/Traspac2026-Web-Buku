import React from 'react'
import { MessageSquare, Star } from 'lucide-react'
import Badge from '@/components/ui/Badge'
import Skeleton from '@/components/ui/Skeleton'
import { getSpineCSSVar, getTintCSSVar } from '@/lib/genres'
import type { Story } from '@/types/api'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface KartuCeritaProps {
  story: Story
  loading?: false
}

interface KartuCeritaSkeletonProps {
  loading: true
}

type Props = KartuCeritaProps | KartuCeritaSkeletonProps

// ---------------------------------------------------------------------------
// Helper: pick the genre with the smallest id
// ---------------------------------------------------------------------------

function getSmallestGenreId(genres: Story['genres']): number | null {
  if (!genres || genres.length === 0) return null
  return genres.reduce((min, g) => (g.id < min ? g.id : min), genres[0].id)
}

// ---------------------------------------------------------------------------
// Skeleton variant
// ---------------------------------------------------------------------------

function KartuCeritaSkeleton(): React.ReactElement {
  return (
    <div
      className="story-card"
      aria-hidden="true"
      style={{ display: 'flex', overflow: 'hidden', minHeight: 160 }}
    >
      {/* Spine */}
      <div
        style={{
          width: 14,
          flexShrink: 0,
          backgroundColor: 'var(--sunken)',
          borderRadius: 'var(--radius-md) 0 0 var(--radius-md)',
        }}
      />
      {/* Content */}
      <div
        style={{
          flex: 1,
          padding: 'var(--space-4)',
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--space-2)',
        }}
      >
        <Skeleton shape="text" lines={2} height="var(--text-xl)" />
        <Skeleton shape="text" width="40%" height="var(--text-sm)" />
        <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
          <Skeleton shape="rect" width={60} height={24} />
          <Skeleton shape="rect" width={60} height={24} />
          <Skeleton shape="rect" width={40} height={24} />
        </div>
        <Skeleton shape="text" width="60%" height="var(--text-sm)" />
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Main card
// ---------------------------------------------------------------------------

function KartuCerita(props: Props): React.ReactElement {
  if (props.loading === true) {
    return <KartuCeritaSkeleton />
  }

  const { story } = props
  const { title, is_anonymous, author, age_rating, genres, stats, public_id } = story
  const { avg_rating, rating_count, message_count } = stats

  // Spine color: use genre with smallest id
  const safeGenres = genres ?? []
  const smallestGenreId = getSmallestGenreId(safeGenres)
  const spineColor = smallestGenreId !== null
    ? getSpineCSSVar(smallestGenreId)
    : 'var(--spine-abu)'

  // Author name
  const authorName = is_anonymous ? 'Penulis Anonim' : author.display_name

  // Genre chips: show first 3, +N for overflow
  const visibleGenres = safeGenres.slice(0, 3)
  const overflowCount = safeGenres.length - visibleGenres.length

  return (
    <a
      href={`/cerita/${public_id}`}
      className="story-card"
      style={{
        display: 'flex',
        overflow: 'hidden',
        textDecoration: 'none',
        color: 'inherit',
      }}
    >
      {/* Genre spine */}
      <div
        aria-hidden="true"
        style={{
          width: 14,
          flexShrink: 0,
          backgroundColor: spineColor,
          borderRadius: 'var(--radius-md) 0 0 var(--radius-md)',
        }}
      />

      {/* Card content */}
      <div
        style={{
          flex: 1,
          padding: 'var(--space-4)',
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--space-2)',
          minWidth: 0,
        }}
      >
        {/* Title — max 2 lines */}
        <h3
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 'var(--text-xl)',
            fontWeight: 700,
            lineHeight: 1.2,
            color: 'var(--ink)',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
            margin: 0,
          }}
        >
          {title}
        </h3>

        {/* Author */}
        <p
          style={{
            fontFamily: 'var(--font-body)',
            fontSize: 'var(--text-sm)',
            color: 'var(--ink-2)',
            margin: 0,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {authorName}
        </p>

        {/* Genre chips row */}
        {safeGenres.length > 0 && (
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 'var(--space-1)',
              alignItems: 'center',
            }}
          >
            {visibleGenres.map((genre) => {
              const tintColor = getTintCSSVar(genre.id)
              return (
                <span
                  key={genre.id}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    padding: '2px 10px',
                    backgroundColor: tintColor,
                    border: 'var(--border)',
                    borderRadius: 'var(--radius-pill)',
                    fontFamily: 'var(--font-body)',
                    fontSize: 'var(--text-xs)',
                    fontWeight: 600,
                    color: 'var(--ink)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {genre.name}
                </span>
              )
            })}
            {overflowCount > 0 && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  padding: '2px 10px',
                  backgroundColor: 'var(--sunken)',
                  border: 'var(--border)',
                  borderRadius: 'var(--radius-pill)',
                  fontFamily: 'var(--font-body)',
                  fontSize: 'var(--text-xs)',
                  fontWeight: 600,
                  color: 'var(--ink-2)',
                  whiteSpace: 'nowrap',
                }}
              >
                {`+${overflowCount}`}
              </span>
            )}
          </div>
        )}

        {/* Age badge */}
        {age_rating && (
          <div>
            <Badge variant="age" value={age_rating.label as 'Semua Umur' | '13+' | '17+' | '21+'} />
          </div>
        )}

        {/* Stats row */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--space-3)',
            flexWrap: 'wrap',
            marginTop: 'auto',
          }}
        >
          {/* Rating */}
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 'var(--space-1)',
              fontFamily: 'var(--font-body)',
              fontSize: 'var(--text-sm)',
              color: 'var(--ink-2)',
            }}
          >
            {avg_rating === null ? (
              <span style={{ color: 'var(--ink-3)', fontStyle: 'italic' }}>
                Belum ada penilaian
              </span>
            ) : (
              <>
                <Star
                  size={14}
                  aria-hidden="true"
                  style={{
                    fill: 'var(--primary)',
                    stroke: 'var(--ink)',
                    strokeWidth: 2,
                    flexShrink: 0,
                  }}
                />
                <span>
                  <strong style={{ fontWeight: 600, color: 'var(--ink)' }}>
                    {avg_rating.toFixed(1)}
                  </strong>
                  {` (${rating_count} penilai)`}
                </span>
              </>
            )}
          </span>

          {/* Message count */}
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 'var(--space-1)',
              fontFamily: 'var(--font-body)',
              fontSize: 'var(--text-sm)',
              color: 'var(--ink-2)',
            }}
          >
            <MessageSquare size={14} aria-hidden="true" style={{ flexShrink: 0 }} />
            {`${message_count} pesan`}
          </span>
        </div>
      </div>
    </a>
  )
}

export default KartuCerita
export { KartuCeritaSkeleton }
export type { KartuCeritaProps, KartuCeritaSkeletonProps }
