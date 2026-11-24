'use client'

/**
 * components/box/DaftarPesan.tsx — Paginated message list for a story box
 *
 * Requirements: 11.1–11.7
 * - Uses useMessages hook for data fetching
 * - Renders root messages + 1 level of replies (indent 24px + left border)
 * - Skeleton saat loading
 * - "Muat lebih banyak" button for cursor pagination
 * - Calls markRead() on mount when isAuthor is true
 * - Inline reply form when "Balas" is clicked
 */

import { useEffect, useState, useCallback } from 'react'
import { useMessages } from '@/hooks/useMessages'
import KartuPesan from '@/components/box/KartuPesan'
import Skeleton from '@/components/ui/Skeleton'
import Button from '@/components/ui/Button'
import Banner from '@/components/ui/Banner'
import Textarea from '@/components/ui/Textarea'
import { api, isAppError } from '@/lib/api'
import { useToast } from '@/components/ui/ToastProvider'
import type { Message } from '@/types/api'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface DaftarPesanProps {
  publicId: string
  /** ID of the currently logged-in user (to hide own reply/report buttons). */
  currentUserId?: string | null
  /** When true, calls markRead() on mount (the story's author opened the box). */
  isAuthor?: boolean
  /** Called when Laporkan is clicked on a message. */
  onLaporkan?: (messageId: string) => void
}

// ---------------------------------------------------------------------------
// Skeleton placeholder for loading state
// ---------------------------------------------------------------------------

function MessageSkeleton() {
  return (
    <div
      style={{
        background: 'var(--surface)',
        border: 'var(--border)',
        borderRadius: 'var(--radius-sm)',
        padding: 'var(--space-4)',
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-3)',
      }}
    >
      {/* Header row */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
        <Skeleton shape="circle" width={32} height={32} />
        <Skeleton shape="text" width="30%" />
      </div>
      {/* Body */}
      <Skeleton shape="text" lines={2} />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Inline reply form
// ---------------------------------------------------------------------------

interface ReplyFormProps {
  publicId: string
  parentId: string
  onCancel: () => void
  onSent: () => void
}

function ReplyForm({ publicId, parentId, onCancel, onSent }: ReplyFormProps) {
  const { toast } = useToast()
  const [body, setBody] = useState('')
  const [isSending, setIsSending] = useState(false)

  const handleSend = async () => {
    const trimmed = body.trim()
    if (!trimmed) return
    setIsSending(true)
    try {
      await api.post(`/stories/${publicId}/messages`, { body: trimmed, parent_id: parentId })
      toast('Balasan terkirim', 'success')
      onSent()
    } catch (err) {
      if (isAppError(err)) {
        toast(err.message, 'error')
      } else {
        toast('Gagal mengirim balasan. Coba lagi.', 'error')
      }
    } finally {
      setIsSending(false)
    }
  }

  return (
    <div
      style={{
        marginLeft: '24px',
        borderLeft: '2px solid var(--ink)',
        paddingLeft: 'var(--space-4)',
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-3)',
      }}
    >
      <Textarea
        label="Balasan"
        value={body}
        onChange={(e) => setBody(e.target.value)}
        maxLength={2000}
        rows={3}
        placeholder="Tulis balasanmu..."
        disabled={isSending}
      />
      <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
        <Button
          variant="primary"
          onClick={handleSend}
          disabled={!body.trim() || isSending}
          loading={isSending}
        >
          Kirim
        </Button>
        <Button variant="secondary" onClick={onCancel} disabled={isSending}>
          Batal
        </Button>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export default function DaftarPesan({
  publicId,
  currentUserId,
  isAuthor = false,
  onLaporkan,
}: DaftarPesanProps) {
  const { messages, isLoading, isLoadingMore, hasMore, loadMore, error, markRead, retry } =
    useMessages(publicId)

  // Active reply: stores the parent message id whose reply form is open
  const [replyingToId, setReplyingToId] = useState<string | null>(null)

  // Mark messages as read when the author opens the box
  useEffect(() => {
    if (isAuthor && !isLoading) {
      markRead().catch(() => {
        // Non-critical — ignore silently
      })
    }
  }, [isAuthor, isLoading, markRead])

  const handleReply = useCallback((parentId: string) => {
    setReplyingToId((prev) => (prev === parentId ? null : parentId))
  }, [])

  const handleReplySent = useCallback(() => {
    setReplyingToId(null)
    // No need to refetch — backend will return new messages on next load
  }, [])

  // ── Loading state ──────────────────────────────────────────────────────

  if (isLoading) {
    return (
      <section
        aria-label="Daftar pesan"
        style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}
      >
        <MessageSkeleton />
        <MessageSkeleton />
        <MessageSkeleton />
      </section>
    )
  }

  // ── Error state ────────────────────────────────────────────────────────

  if (error) {
    return (
      <section aria-label="Daftar pesan">
        <Banner
          variant="error"
          action={
            <Button variant="secondary" onClick={retry}>
              Coba lagi
            </Button>
          }
        >
          Gagal memuat pesan.
        </Banner>
      </section>
    )
  }

  // ── Empty state ────────────────────────────────────────────────────────

  if (messages.length === 0) {
    return (
      <section aria-label="Daftar pesan">
        <p
          style={{
            fontFamily: 'var(--font-body)',
            fontSize: 'var(--text-sm)',
            color: 'var(--ink-2)',
          }}
        >
          Belum ada pesan.
        </p>
      </section>
    )
  }

  // ── Render messages ────────────────────────────────────────────────────

  // Separate root messages from replies (parent_id === null = root)
  const rootMessages = messages.filter((m) => m.parent_id === null)

  // Build a map of replies grouped by parent_id from the flat list
  const repliesMap = messages.reduce<Record<string, Message[]>>((acc, m) => {
    if (m.parent_id !== null) {
      if (!acc[m.parent_id]) acc[m.parent_id] = []
      acc[m.parent_id].push(m)
    }
    return acc
  }, {})

  return (
    <section
      aria-label="Daftar pesan"
      style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}
    >
      {rootMessages.map((message) => {
        const replies = message.replies ?? repliesMap[message.id] ?? []

        return (
          <div key={message.id} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            {/* Root message */}
            <KartuPesan
              message={message}
              currentUserId={currentUserId}
              onReply={handleReply}
              onLaporkan={onLaporkan}
            />

            {/* Replies (1 level deep) */}
            {replies.map((reply) => (
              <KartuPesan
                key={reply.id}
                message={reply}
                currentUserId={currentUserId}
                onLaporkan={onLaporkan}
                isReply
              />
            ))}

            {/* Inline reply form */}
            {replyingToId === message.id && (
              <ReplyForm
                publicId={publicId}
                parentId={message.id}
                onCancel={() => setReplyingToId(null)}
                onSent={handleReplySent}
              />
            )}
          </div>
        )
      })}

      {/* Load more */}
      {hasMore && (
        <Button
          variant="secondary"
          onClick={loadMore}
          disabled={isLoadingMore}
          loading={isLoadingMore}
          style={{ alignSelf: 'flex-start' }}
        >
          Muat lebih banyak
        </Button>
      )}
    </section>
  )
}

export type { DaftarPesanProps }
