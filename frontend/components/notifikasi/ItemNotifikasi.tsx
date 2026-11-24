'use client'

/**
 * components/notifikasi/ItemNotifikasi.tsx
 *
 * A single notification row: Lucide icon + sentence from payload + relative time.
 * Requirements: 15.5–15.6
 *
 * - Sentence templates from DESIGN.md §12.8 (7 types)
 * - Unread: blue dot (--link) + background (--link-tint)
 * - Click: PATCH /notifications/:id/read → navigate to destination
 * - All colours/sizes via CSS variables only
 */

import { useCallback } from 'react'
import { useRouter } from 'next/navigation'
import {
  Star,
  MessageCircle,
  MessageSquare,
  AlertCircle,
  ShieldAlert,
  ShieldCheck,
  Flag,
} from 'lucide-react'
import { api } from '@/lib/api'
import type { Notification, NotificationType } from '@/types/api'

// ─── Sentence templates ───────────────────────────────────────────────────────

function buildSentence(notif: Notification): string {
  const p = notif.payload
  switch (notif.type) {
    case 'story_rated':
      return `${p.reviewer_label ?? 'Seseorang'} memberi ${p.rating ?? '?'} bintang di "${p.story_title ?? '…'}".`
    case 'message_received':
      return `${p.sender_label ?? 'Seseorang'} mengirim pesan di "${p.story_title ?? '…'}".`
    case 'message_reply':
      return `${p.sender_label ?? 'Seseorang'} membalas pesanmu di "${p.story_title ?? '…'}".`
    case 'report_status_changed':
      return `Laporanmu sekarang berstatus ${p.status ?? '…'}.`
    case 'sanction_warning':
      return `Akunmu akan diblokir ${p.time ?? '…'}. Alasan: ${p.reason ?? '…'}.`
    case 'sanction_revoked':
      return 'Blokir akunmu dibatalkan.'
    case 'report_received':
      return `Ada laporan baru (${p.reason ?? '…'}).`
    default:
      return 'Notifikasi baru.'
  }
}

// ─── Navigation destinations ──────────────────────────────────────────────────

function buildHref(notif: Notification): string {
  const p = notif.payload
  switch (notif.type) {
    case 'story_rated':
    case 'message_received':
    case 'message_reply':
      return p.story_public_id ? `/cerita/${p.story_public_id}` : '/notifikasi'
    case 'report_status_changed':
      return '/dashboard'
    case 'sanction_warning':
    case 'sanction_revoked':
      return '/dashboard'
    case 'report_received':
      return p.report_id ? `/admin/laporan/${p.report_id}` : '/admin/laporan'
    default:
      return '/notifikasi'
  }
}

// ─── Icon per type ────────────────────────────────────────────────────────────

const ICON_SIZE = 18
const ICON_STROKE = 2

function NotifIcon({ type }: { type: NotificationType }) {
  const sharedProps = {
    size: ICON_SIZE,
    strokeWidth: ICON_STROKE,
    'aria-hidden': true as const,
    style: { flexShrink: 0, color: 'var(--ink-2)' },
  } as const

  switch (type) {
    case 'story_rated':
      return <Star {...sharedProps} />
    case 'message_received':
      return <MessageCircle {...sharedProps} />
    case 'message_reply':
      return <MessageSquare {...sharedProps} />
    case 'report_status_changed':
      return <AlertCircle {...sharedProps} />
    case 'sanction_warning':
      return <ShieldAlert {...sharedProps} />
    case 'sanction_revoked':
      return <ShieldCheck {...sharedProps} />
    case 'report_received':
      return <Flag {...sharedProps} />
    default:
      return <AlertCircle {...sharedProps} />
  }
}

// ─── Relative time ────────────────────────────────────────────────────────────

function formatRelativeTime(isoString: string): string {
  const diffMs = Date.now() - new Date(isoString).getTime()
  const diffSec = Math.floor(diffMs / 1000)
  if (diffSec < 60) return 'baru saja'
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `${diffMin} mnt lalu`
  const diffHour = Math.floor(diffMin / 60)
  if (diffHour < 24) return `${diffHour} jam lalu`
  const diffDay = Math.floor(diffHour / 24)
  if (diffDay < 30) return `${diffDay} hari lalu`
  return new Date(isoString).toLocaleDateString('id-ID')
}

// ─── Component ────────────────────────────────────────────────────────────────

export interface ItemNotifikasiProps {
  notification: Notification
  /** Called after the read PATCH completes (e.g. for the parent to mutate SWR cache). */
  onRead?: (id: string) => void
}

export default function ItemNotifikasi({ notification, onRead }: ItemNotifikasiProps) {
  const router = useRouter()
  const isUnread = notification.read_at === null

  const handleClick = useCallback(async () => {
    const href = buildHref(notification)
    // Fire-and-forget: mark read, then navigate regardless of outcome
    try {
      await api.patch(`/notifications/${notification.id}/read`)
      onRead?.(notification.id)
    } catch {
      // non-critical — navigate anyway
    }
    router.push(href)
  }, [notification, onRead, router])

  const sentence = buildSentence(notification)
  const relativeTime = formatRelativeTime(notification.created_at)

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={sentence}
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: 'var(--space-3)',
        width: '100%',
        padding: 'var(--space-3) var(--space-4)',
        background: isUnread ? 'var(--link-tint)' : 'transparent',
        border: 'none',
        borderBottom: '1px solid var(--line)',
        cursor: 'pointer',
        textAlign: 'left',
        fontFamily: 'var(--font-body)',
      }}
      className="focus-ring"
    >
      {/* Lucide icon */}
      <span
        style={{
          display: 'flex',
          alignItems: 'center',
          paddingTop: '2px',
          flexShrink: 0,
        }}
      >
        <NotifIcon type={notification.type} />
      </span>

      {/* Text content */}
      <span
        style={{
          flex: 1,
          minWidth: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: '2px',
        }}
      >
        <span
          style={{
            fontSize: 'var(--text-sm)',
            color: 'var(--ink)',
            lineHeight: 1.4,
            fontWeight: isUnread ? 600 : 400,
          }}
        >
          {sentence}
        </span>
        <span
          data-testid="relative-time"
          style={{
            fontSize: 'var(--text-xs)',
            color: 'var(--ink-3)',
            lineHeight: 1.3,
          }}
        >
          {relativeTime}
        </span>
      </span>

      {/* Unread dot */}
      {isUnread && (
        <span
          data-testid="unread-dot"
          aria-hidden="true"
          style={{
            flexShrink: 0,
            alignSelf: 'center',
            width: '8px',
            height: '8px',
            borderRadius: 'var(--radius-round, 50%)',
            backgroundColor: 'var(--link)',
          }}
        />
      )}
    </button>
  )
}
