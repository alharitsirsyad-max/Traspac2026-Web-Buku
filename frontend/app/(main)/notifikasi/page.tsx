'use client'

/**
 * Halaman Notifikasi (/notifikasi)
 *
 * Requirements: 15.7–15.8
 * - Cursor-paginated list of notifications (Req 15.4)
 * - "Tandai semua dibaca" → POST /notifications/read-all (Req 15.8)
 * - Empty state with MascotSlot mascot-empty (Req 15.7)
 * - All styles via CSS variables only
 */

import { useCallback } from 'react'
import { useNotificationPage } from '@/hooks/useNotifications'
import ItemNotifikasi from '@/components/notifikasi/ItemNotifikasi'
import MascotSlot from '@/components/ui/MascotSlot'
import Skeleton from '@/components/ui/Skeleton'
import Button from '@/components/ui/Button'
import Banner from '@/components/ui/Banner'
import type { Notification } from '@/types/api'

// ─── Sub-components ───────────────────────────────────────────────────────────

function LoadingSkeletons() {
  return (
    <div
      style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}
      aria-label="Memuat notifikasi"
    >
      {Array.from({ length: 5 }, (_, i) => (
        <Skeleton key={i} shape="rect" height="64px" />
      ))}
    </div>
  )
}

function EmptyState() {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 'var(--space-4)',
        padding: 'var(--space-8) var(--space-4)',
        textAlign: 'center',
      }}
    >
      <MascotSlot name="mascot-empty" />
      <p
        style={{
          margin: 0,
          fontFamily: 'var(--font-body)',
          fontSize: 'var(--text-base)',
          color: 'var(--ink-2)',
        }}
      >
        Belum ada notifikasi.
      </p>
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function NotifikasiPage() {
  const { notifications, isLoading, error, hasMore, loadMore, markAllRead, mutate } = useNotificationPage()

  const handleRead = useCallback(
    (id: string) => {
      // Optimistic update: mark item as read in local state by updating read_at
      // The hook doesn't expose a setter, so we rely on the item's read_at being set
      // by ItemNotifikasi internally; this callback can be used by parent for cache updates.
      // No-op here since useNotificationPage maintains its own state independently.
      void id
    },
    []
  )

  const isListEmpty = !isLoading && !error && notifications.length === 0

  return (
    <main
      style={{
        maxWidth: '640px',
        margin: '0 auto',
        padding: 'var(--space-6) var(--space-4)',
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 'var(--space-5)',
          gap: 'var(--space-3)',
        }}
      >
        <h1
          style={{
            margin: 0,
            fontFamily: 'var(--font-heading)',
            fontSize: 'var(--text-2xl)',
            color: 'var(--ink)',
          }}
        >
          Notifikasi
        </h1>
        <Button
          variant="secondary"
          onClick={markAllRead}
          disabled={isLoading || isListEmpty}
          disabledReason={isListEmpty ? 'Tidak ada notifikasi untuk ditandai' : undefined}
        >
          Tandai semua dibaca
        </Button>
      </div>

      {/* Loading state */}
      {isLoading && notifications.length === 0 && <LoadingSkeletons />}

      {/* Error state */}
      {error && !isLoading && (
        <Banner
          variant="error"
          action={
            <Button variant="secondary" onClick={() => mutate()}>
              Coba lagi
            </Button>
          }
        >
          Gagal memuat notifikasi. Periksa koneksimu.
        </Banner>
      )}

      {/* Empty state */}
      {isListEmpty && <EmptyState />}

      {/* Notification list */}
      {notifications.length > 0 && (
        <div
          style={{
            border: '2px solid var(--ink)',
            borderRadius: 'var(--radius-md)',
            overflow: 'hidden',
          }}
        >
          {notifications.map((notification: Notification) => (
            <ItemNotifikasi
              key={notification.id}
              notification={notification}
              onRead={handleRead}
            />
          ))}
        </div>
      )}

      {/* Load more */}
      {hasMore && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            marginTop: 'var(--space-4)',
          }}
        >
          <Button
            variant="secondary"
            onClick={loadMore}
            loading={isLoading}
          >
            Muat lebih banyak
          </Button>
        </div>
      )}
    </main>
  )
}
