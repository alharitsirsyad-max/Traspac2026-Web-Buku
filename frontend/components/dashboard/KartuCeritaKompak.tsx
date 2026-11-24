'use client'

/**
 * KartuCeritaKompak — compact story card for the author dashboard
 *
 * Requirements: 13.7, 13.10, 13.11
 * - Shows view_count, avg_rating, rating_count, unread_message_count
 * - Unread badge at card corner when unread_message_count > 0
 * - Status overlay label for hidden/removed stories
 * - Actions: Buka, Salin link, Hapus (with confirm dialog)
 * - DELETE /stories/:id on confirm → calls onDeleted(id)
 */

import { useState } from 'react'
import { ExternalLink, Copy, Trash2, Star, Eye, MessageSquare } from 'lucide-react'
import Button from '@/components/ui/Button'
import Skeleton from '@/components/ui/Skeleton'
import { getSpineCSSVar } from '@/lib/genres'
import { api } from '@/lib/api'
import { useToast } from '@/components/ui/ToastProvider'
import type { StoryDashboard } from '@/types/api'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface KartuCeritaKompakProps {
  story: StoryDashboard
  onDeleted: (id: string) => void
}

interface KartuCeritaKompakSkeletonProps {
  loading: true
}

// ---------------------------------------------------------------------------
// Skeleton variant
// ---------------------------------------------------------------------------

export function KartuCeritaKompakSkeleton(): React.ReactElement {
  return (
    <div
      aria-hidden="true"
      style={{
        display: 'flex',
        overflow: 'hidden',
        border: 'var(--border)',
        borderRadius: 'var(--radius-md)',
        background: 'var(--surface)',
        boxShadow: 'var(--shadow-sm)',
        minHeight: 90,
      }}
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
          padding: 'var(--space-3)',
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--space-2)',
        }}
      >
        <Skeleton shape="text" width="70%" height="var(--text-lg)" />
        <Skeleton shape="text" width="50%" height="var(--text-sm)" />
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Status label config
// ---------------------------------------------------------------------------

const STATUS_LABEL: Record<'hidden' | 'removed', string> = {
  hidden: 'Disembunyikan',
  removed: 'Dihapus moderator',
}

// ---------------------------------------------------------------------------
// Confirm delete dialog (inline, no Modal import to keep it lightweight)
// ---------------------------------------------------------------------------

interface ConfirmDeleteProps {
  onConfirm: () => void
  onCancel: () => void
  isDeleting: boolean
}

function ConfirmDelete({ onConfirm, onCancel, isDeleting }: ConfirmDeleteProps): React.ReactElement {
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 10,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 'var(--space-3)',
        background: 'var(--surface)',
        border: 'var(--border)',
        borderRadius: 'var(--radius-md)',
        padding: 'var(--space-4)',
      }}
    >
      <p
        style={{
          fontFamily: 'var(--font-body)',
          fontSize: 'var(--text-base)',
          fontWeight: 600,
          color: 'var(--ink)',
          margin: 0,
          textAlign: 'center',
        }}
      >
        Hapus cerita ini?
      </p>
      <p
        style={{
          fontFamily: 'var(--font-body)',
          fontSize: 'var(--text-sm)',
          color: 'var(--ink-2)',
          margin: 0,
          textAlign: 'center',
        }}
      >
        Tindakan ini tidak bisa dibatalkan.
      </p>
      <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
        <Button variant="secondary" onClick={onCancel} disabled={isDeleting}>
          Batal
        </Button>
        <Button
          variant="danger"
          onClick={onConfirm}
          loading={isDeleting}
          disabledReason="Sedang menghapus..."
        >
          Ya, hapus
        </Button>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

function KartuCeritaKompak({ story, onDeleted }: KartuCeritaKompakProps): React.ReactElement {
  const [showConfirm, setShowConfirm] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const { addToast } = useToast()

  const {
    id,
    public_id,
    title,
    genres,
    stats,
    status,
    unread_message_count,
  } = story

  // Spine color: smallest genre id
  const smallestGenreId = genres.length > 0
    ? genres.reduce((min, g) => (g.id < min ? g.id : min), genres[0].id)
    : null
  const spineColor = smallestGenreId !== null
    ? getSpineCSSVar(smallestGenreId)
    : 'var(--spine-abu)'

  const { view_count, avg_rating, rating_count } = stats
  const isNonActive = status === 'hidden' || status === 'removed'

  // --- Handlers ---------------------------------------------------------

  async function handleDelete(): Promise<void> {
    setIsDeleting(true)
    try {
      await api.delete(`/stories/${id}`)
      onDeleted(id)
    } catch {
      addToast({
        message: 'Gagal menghapus cerita. Coba lagi.',
        variant: 'error',
      })
    } finally {
      setIsDeleting(false)
      setShowConfirm(false)
    }
  }

  async function handleCopyLink(): Promise<void> {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/cerita/${public_id}`)
      addToast({ message: 'Link disalin', variant: 'success' })
    } catch {
      addToast({ message: 'Gagal menyalin link.', variant: 'error' })
    }
  }

  // --- Render -----------------------------------------------------------

  return (
    <div
      style={{
        position: 'relative',
        display: 'flex',
        overflow: 'hidden',
        border: 'var(--border)',
        borderRadius: 'var(--radius-md)',
        background: 'var(--surface)',
        boxShadow: 'var(--shadow-sm)',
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

      {/* Card body */}
      <div
        style={{
          flex: 1,
          padding: 'var(--space-3)',
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--space-2)',
          minWidth: 0,
        }}
      >
        {/* Title row + unread badge */}
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--space-2)' }}>
          <h3
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 'var(--text-lg)',
              fontWeight: 700,
              color: 'var(--ink)',
              margin: 0,
              flex: 1,
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
              lineHeight: 1.3,
            }}
          >
            {title}
          </h3>

          {/* Unread badge */}
          {unread_message_count > 0 && (
            <span
              role="status"
              aria-label={`${unread_message_count} pesan belum dibaca`}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                minWidth: 20,
                height: 20,
                padding: '0 6px',
                backgroundColor: 'var(--link)',
                color: 'var(--surface)',
                borderRadius: 'var(--radius-pill)',
                fontFamily: 'var(--font-body)',
                fontSize: 'var(--text-xs)',
                fontWeight: 700,
              }}
            >
              {unread_message_count}
            </span>
          )}
        </div>

        {/* Stats row */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 'var(--space-3)',
            fontFamily: 'var(--font-body)',
            fontSize: 'var(--text-sm)',
            color: 'var(--ink-2)',
          }}
        >
          {/* Pembaca */}
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-1)' }}>
            <Eye size={13} aria-hidden="true" />
            <strong style={{ fontWeight: 600, color: 'var(--ink)' }}>{view_count}</strong>
            {' pembaca'}
          </span>

          {/* Rating */}
          {avg_rating !== null ? (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-1)' }}>
              <Star
                size={13}
                aria-hidden="true"
                style={{ fill: 'var(--primary)', stroke: 'var(--ink)', strokeWidth: 2 }}
              />
              <strong style={{ fontWeight: 600, color: 'var(--ink)' }}>
                {avg_rating.toFixed(1)}
              </strong>
            </span>
          ) : (
            <span style={{ color: 'var(--ink-3)', fontStyle: 'italic' }}>Belum ada penilaian</span>
          )}

          {/* Penilai */}
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-1)' }}>
            {rating_count}{' penilai'}
          </span>

          {/* Pesan */}
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-1)' }}>
            <MessageSquare size={13} aria-hidden="true" />
            {stats.message_count}{' pesan'}
          </span>
        </div>

        {/* Action row */}
        <div
          style={{
            display: 'flex',
            gap: 'var(--space-2)',
            flexWrap: 'wrap',
            marginTop: 'var(--space-1)',
          }}
        >
          <a
            href={`/cerita/${public_id}`}
            className="btn-secondary"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 'var(--space-1)',
              fontSize: 'var(--text-sm)',
              padding: '6px 14px',
              textDecoration: 'none',
              height: 'auto',
            }}
          >
            <ExternalLink size={13} aria-hidden="true" />
            Buka
          </a>

          <button
            type="button"
            className="btn-secondary"
            onClick={handleCopyLink}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 'var(--space-1)',
              fontSize: 'var(--text-sm)',
              padding: '6px 14px',
              height: 'auto',
              cursor: 'pointer',
            }}
          >
            <Copy size={13} aria-hidden="true" />
            Salin link
          </button>

          <button
            type="button"
            className="btn-danger"
            onClick={() => setShowConfirm(true)}
            aria-label={`Hapus cerita: ${title}`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 'var(--space-1)',
              fontSize: 'var(--text-sm)',
              padding: '6px 14px',
              height: 'auto',
              cursor: 'pointer',
            }}
          >
            <Trash2 size={13} aria-hidden="true" />
            Hapus
          </button>
        </div>
      </div>

      {/* Status overlay for hidden/removed */}
      {isNonActive && (
        <div
          aria-label={`Status: ${STATUS_LABEL[status as 'hidden' | 'removed']}`}
          style={{
            position: 'absolute',
            top: 'var(--space-2)',
            right: 'var(--space-2)',
            padding: '2px 10px',
            backgroundColor: status === 'hidden' ? 'var(--tint-kunyit)' : 'var(--danger-tint)',
            border: 'var(--border)',
            borderRadius: 'var(--radius-pill)',
            fontFamily: 'var(--font-body)',
            fontSize: 'var(--text-xs)',
            fontWeight: 700,
            color: 'var(--ink)',
          }}
        >
          {STATUS_LABEL[status as 'hidden' | 'removed']}
        </div>
      )}

      {/* Confirm delete overlay */}
      {showConfirm && (
        <ConfirmDelete
          onConfirm={handleDelete}
          onCancel={() => setShowConfirm(false)}
          isDeleting={isDeleting}
        />
      )}
    </div>
  )
}

export default KartuCeritaKompak
export type { KartuCeritaKompakProps }
