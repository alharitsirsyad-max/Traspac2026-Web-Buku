'use client'

/**
 * components/box/KartuPesan.tsx — Single message card inside a story box
 *
 * Requirements: 11.1–11.7
 * - Avatar 32px + nama/stempel anonim + waktu relatif
 * - is_author_reply → label "Penulis"
 * - status removed → ganti isi dengan "Pesan ini dihapus oleh moderator"
 * - Tombol "Balas" (tidak muncul untuk pesan milik pengguna sendiri)
 * - Tombol "Laporkan" (tidak muncul untuk pesan milik pengguna sendiri)
 */

import Avatar from '@/components/ui/Avatar'
import Button from '@/components/ui/Button'
import type { Message } from '@/types/api'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatRelativeTime(isoString: string): string {
  const diff = Date.now() - new Date(isoString).getTime()
  const seconds = Math.floor(diff / 1000)
  if (seconds < 60) return 'baru saja'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes} menit lalu`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} jam lalu`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days} hari lalu`
  const months = Math.floor(days / 30)
  if (months < 12) return `${months} bulan lalu`
  return `${Math.floor(months / 12)} tahun lalu`
}

function getDisplayName(message: Message): string {
  if (message.is_anonymous) {
    return 'Anonim'
  }
  return message.user.display_name
}

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface KartuPesanProps {
  message: Message
  /** ID of the currently logged-in user. Used to hide Balas/Laporkan on own messages. */
  currentUserId?: string | null
  /** Called when Balas is clicked — parent handles the reply form. */
  onReply?: (parentId: string) => void
  /** Called when Laporkan is clicked. */
  onLaporkan?: (messageId: string) => void
  /** When true, renders with reply indentation styling (24px indent + left border). */
  isReply?: boolean
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function KartuPesan({
  message,
  currentUserId,
  onReply,
  onLaporkan,
  isReply = false,
}: KartuPesanProps) {
  const isRemoved = message.status === 'removed'
  const isOwnMessage = currentUserId != null && message.user_id === currentUserId
  const displayName = getDisplayName(message)
  const isAnonymous = message.is_anonymous

  const cardStyle: React.CSSProperties = {
    background: 'var(--surface)',
    border: 'var(--border)',
    borderRadius: 'var(--radius-sm)',
    padding: 'var(--space-4)',
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--space-3)',
    ...(isReply
      ? {
          marginLeft: '24px',
          borderLeft: '2px solid var(--ink)',
          background: 'var(--sunken)',
        }
      : {}),
  }

  return (
    <article style={cardStyle}>
      {/* Header */}
      {!isRemoved && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--space-2)',
          }}
        >
          <Avatar
            src={isAnonymous ? null : message.user.avatar_url}
            name={displayName}
            userId={message.user_id ?? undefined}
            size={32}
            isAnonymous={isAnonymous}
          />

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--space-2)',
              flexWrap: 'wrap',
              flex: 1,
            }}
          >
            <span
              style={{
                fontFamily: 'var(--font-body)',
                fontSize: 'var(--text-sm)',
                fontWeight: 600,
                color: 'var(--ink)',
              }}
            >
              {displayName}
            </span>

            {message.is_author_reply && (
              <span
                style={{
                  fontFamily: 'var(--font-body)',
                  fontSize: 'var(--text-xs)',
                  fontWeight: 600,
                  color: 'var(--ink)',
                  background: 'var(--primary)',
                  border: 'var(--border)',
                  borderRadius: 'var(--radius-xs)',
                  padding: '1px var(--space-2)',
                }}
              >
                Penulis
              </span>
            )}

            <span
              style={{
                fontFamily: 'var(--font-body)',
                fontSize: 'var(--text-xs)',
                color: 'var(--ink-2)',
                marginLeft: 'auto',
              }}
            >
              {formatRelativeTime(message.created_at)}
            </span>
          </div>
        </div>
      )}

      {/* Body */}
      {isRemoved ? (
        <p
          style={{
            fontFamily: 'var(--font-body)',
            fontSize: 'var(--text-sm)',
            color: 'var(--ink-2)',
            fontStyle: 'italic',
            margin: 0,
          }}
        >
          Pesan ini dihapus oleh moderator
        </p>
      ) : (
        <p
          style={{
            fontFamily: 'var(--font-body)',
            fontSize: 'var(--text-base)',
            color: 'var(--ink)',
            margin: 0,
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
          }}
        >
          {message.body}
        </p>
      )}

      {/* Actions */}
      {!isRemoved && !isOwnMessage && (
        <div
          style={{
            display: 'flex',
            gap: 'var(--space-2)',
          }}
        >
          {onReply && (
            <Button
              variant="ghost"
              onClick={() => onReply(message.id)}
              style={{ padding: '0 var(--space-3)', height: '32px', fontSize: 'var(--text-sm)' }}
            >
              Balas
            </Button>
          )}
          {onLaporkan && (
            <Button
              variant="ghost"
              onClick={() => onLaporkan(message.id)}
              style={{ padding: '0 var(--space-3)', height: '32px', fontSize: 'var(--text-sm)' }}
              aria-label="Laporkan pesan ini"
            >
              Laporkan
            </Button>
          )}
        </div>
      )}
    </article>
  )
}

export type { KartuPesanProps }
