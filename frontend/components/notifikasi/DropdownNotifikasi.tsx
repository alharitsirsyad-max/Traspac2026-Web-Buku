'use client'

/**
 * components/notifikasi/DropdownNotifikasi.tsx
 *
 * Dropdown panel showing 5 latest notifications (desktop).
 * Requirements: 15.3–15.4
 *
 * - Renders up to 5 notifications from GET /notifications?limit=5
 * - "Lihat semua" link → /notifikasi
 * - Each item is a simple row: dot (unread) + text summary + relative time
 * - Marks individual notification read on click via PATCH /notifications/:id/read
 *   then navigates to target (handled by parent / ItemNotifikasi — task 33)
 * - For now renders minimal rows until ItemNotifikasi (task 33) is built
 */

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback } from 'react'
import { useNotificationList } from '@/hooks/useNotifications'
import { api } from '@/lib/api'
import type { Notification } from '@/types/api'

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Format createdAt into a short relative string (Indonesian). */
function formatRelative(isoString: string): string {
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

/** Derive a short label from the notification for the dropdown row. */
function getNotifLabel(notif: Notification): string {
  const p = notif.payload
  switch (notif.type) {
    case 'story_rated':
      return `${p.label ?? 'Seseorang'} memberi ${p.n ?? '?'} bintang di "${p.title ?? '…'}".`
    case 'message_received':
      return `${p.label ?? 'Seseorang'} mengirim pesan di "${p.title ?? '…'}".`
    case 'message_reply':
      return `${p.label ?? 'Seseorang'} membalas pesanmu di "${p.title ?? '…'}".`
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

/** Derive navigation target from notification payload. */
function getNotifHref(notif: Notification): string {
  const p = notif.payload
  switch (notif.type) {
    case 'story_rated':
    case 'message_received':
      return p.story_id ? `/cerita/${p.story_id}` : '/notifikasi'
    case 'message_reply':
      return p.story_id ? `/cerita/${p.story_id}` : '/notifikasi'
    case 'report_status_changed':
      return p.report_id ? `/dashboard` : '/notifikasi'
    case 'report_received':
      return p.report_id ? `/admin/laporan/${p.report_id}` : '/admin/laporan'
    default:
      return '/notifikasi'
  }
}

// ─── Row component ────────────────────────────────────────────────────────────

interface NotifRowProps {
  notif: Notification
  onRead: (id: string, href: string) => void
}

function NotifRow({ notif, onRead }: NotifRowProps) {
  const href = getNotifHref(notif)
  const isUnread = notif.read_at === null

  return (
    <button
      type="button"
      onClick={() => onRead(notif.id, href)}
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: 'var(--space-3)',
        width: '100%',
        padding: 'var(--space-3) var(--space-4)',
        background: isUnread ? 'var(--link-tint, #eff6ff)' : 'transparent',
        border: 'none',
        borderBottom: '1px solid var(--line)',
        cursor: 'pointer',
        textAlign: 'left',
      }}
      className="focus-ring"
      aria-label={getNotifLabel(notif)}
    >
      {/* Unread dot */}
      <span
        aria-hidden="true"
        style={{
          flexShrink: 0,
          marginTop: '6px',
          width: '8px',
          height: '8px',
          borderRadius: 'var(--radius-round)',
          backgroundColor: isUnread ? 'var(--link)' : 'transparent',
          border: isUnread ? 'none' : '2px solid transparent',
        }}
      />

      {/* Text */}
      <span style={{ flex: 1, minWidth: 0 }}>
        <span
          style={{
            display: 'block',
            fontSize: 'var(--text-sm)',
            color: 'var(--ink)',
            lineHeight: 1.4,
            fontWeight: isUnread ? 600 : 400,
          }}
        >
          {getNotifLabel(notif)}
        </span>
        <span
          style={{
            display: 'block',
            fontSize: 'var(--text-xs)',
            color: 'var(--ink-2)',
            marginTop: '2px',
          }}
        >
          {formatRelative(notif.created_at)}
        </span>
      </span>
    </button>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

interface DropdownNotifikasiProps {
  onClose: () => void
}

export default function DropdownNotifikasi({ onClose }: DropdownNotifikasiProps) {
  const { notifications, isLoading, mutate } = useNotificationList()
  const router = useRouter()

  const handleRead = useCallback(
    async (id: string, href: string) => {
      onClose()
      // Fire-and-forget: mark read then navigate
      try {
        await api.patch(`/notifications/${id}/read`)
        mutate()
      } catch {
        // non-critical — navigate anyway
      }
      router.push(href)
    },
    [onClose, mutate, router]
  )

  return (
    <div
      role="region"
      aria-label="Notifikasi terbaru"
      style={{
        position: 'absolute',
        right: 0,
        top: 'calc(100% + var(--space-2))',
        width: '340px',
        backgroundColor: 'var(--surface)',
        border: 'var(--border)',
        borderRadius: 'var(--radius-sm)',
        boxShadow: 'var(--shadow-md)',
        overflow: 'hidden',
        zIndex: 100,
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: 'var(--space-3) var(--space-4)',
          borderBottom: 'var(--border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <span
          style={{
            fontSize: 'var(--text-sm)',
            fontWeight: 700,
            color: 'var(--ink)',
          }}
        >
          Notifikasi
        </span>
      </div>

      {/* Content */}
      {isLoading ? (
        <div style={{ padding: 'var(--space-4)', textAlign: 'center' }}>
          {/* Simple skeleton rows */}
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              style={{
                height: '48px',
                backgroundColor: 'var(--sunken)',
                borderRadius: 'var(--radius-sm)',
                marginBottom: 'var(--space-2)',
                opacity: 0.7,
              }}
            />
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <div
          style={{
            padding: 'var(--space-5)',
            textAlign: 'center',
            fontSize: 'var(--text-sm)',
            color: 'var(--ink-2)',
          }}
        >
          Belum ada notifikasi.
        </div>
      ) : (
        <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {notifications.map((notif) => (
            <li key={notif.id}>
              <NotifRow notif={notif} onRead={handleRead} />
            </li>
          ))}
        </ul>
      )}

      {/* Footer */}
      <div style={{ borderTop: 'var(--border)' }}>
        <Link
          href="/notifikasi"
          onClick={onClose}
          style={{
            display: 'block',
            padding: 'var(--space-3) var(--space-4)',
            textAlign: 'center',
            fontSize: 'var(--text-sm)',
            fontWeight: 600,
            color: 'var(--link)',
            textDecoration: 'none',
          }}
          className="focus-ring"
        >
          Lihat semua
        </Link>
      </div>
    </div>
  )
}
