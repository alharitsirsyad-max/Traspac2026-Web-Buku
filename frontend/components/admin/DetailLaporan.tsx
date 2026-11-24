'use client'

/**
 * components/admin/DetailLaporan.tsx
 *
 * Requirements: 16.13–16.16
 *
 * Displays full report detail for an admin:
 * - Target content summary (story / message)
 * - Target author's real identity — marked "Hanya admin yang melihat ini"
 * - Report reasons + note
 * - Status history
 * - Forward-only status actions: Proses laporan / Tandai selesai
 * - Follow-up actions: update story/message status, block user
 */

import { useState, useCallback } from 'react'
import { Lock } from 'lucide-react'
import Avatar from '@/components/ui/Avatar'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Skeleton from '@/components/ui/Skeleton'
import Modal from '@/components/ui/Modal'
import { useToast } from '@/components/ui/ToastProvider'
import type {
  AdminReport,
  ReportStatus,
  StoryStatus,
  MessageStatus,
  AuthorAdmin,
} from '@/types/api'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

const REASON_LABEL: Record<string, string> = {
  spam: 'Spam atau iklan',
  adult_content: 'Konten dewasa / tidak sesuai usia',
  hate_speech: 'SARA atau ujaran kebencian',
  violence: 'Kekerasan atau ancaman',
  harassment: 'Pelecehan atau bullying',
  plagiarism: 'Plagiarisme / melanggar hak cipta',
  personal_data: 'Menyebarkan data pribadi',
  other: 'Lainnya',
}

const STATUS_LABEL: Record<ReportStatus, string> = {
  pending: 'Menunggu',
  processing: 'Diproses',
  resolved: 'Selesai',
}

const STATUS_BG: Record<ReportStatus, string> = {
  pending: 'var(--tint-kunyit)',
  processing: 'var(--tint-langit)',
  resolved: 'var(--tint-daun)',
}

const STORY_STATUS_LABEL: Record<StoryStatus, string> = {
  active: 'Aktif',
  hidden: 'Sembunyikan',
  removed: 'Hapus',
}

// ─── Shared styles ────────────────────────────────────────────────────────────

const sectionStyle: React.CSSProperties = {
  border: '2px solid var(--ink)',
  borderRadius: 'var(--radius-md)',
  backgroundColor: 'var(--surface)',
  boxShadow: 'var(--shadow-sm)',
  padding: 'var(--space-5)',
}

const labelStyle: React.CSSProperties = {
  fontFamily: 'var(--font-body)',
  fontSize: 'var(--text-xs)',
  fontWeight: 600,
  color: 'var(--ink-2)',
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  margin: '0 0 var(--space-1) 0',
}

const bodyStyle: React.CSSProperties = {
  fontFamily: 'var(--font-body)',
  fontSize: 'var(--text-sm)',
  color: 'var(--ink)',
  margin: 0,
}

// ─── Status badge ─────────────────────────────────────────────────────────────

interface StatusBadgeProps {
  status: ReportStatus
}

function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <span
      style={{
        display: 'inline-block',
        padding: '2px 10px',
        border: '2px solid var(--ink)',
        borderRadius: 'var(--radius-sm)',
        backgroundColor: STATUS_BG[status],
        fontFamily: 'var(--font-body)',
        fontSize: 'var(--text-sm)',
        fontWeight: 600,
        color: 'var(--ink)',
      }}
    >
      {STATUS_LABEL[status]}
    </span>
  )
}

// ─── Admin-only identity banner ────────────────────────────────────────────────

interface AdminOnlyAuthorProps {
  author: AuthorAdmin
}

function AdminOnlyAuthor({ author }: AdminOnlyAuthorProps) {
  return (
    <div
      style={{
        border: '2px solid var(--ink)',
        borderRadius: 'var(--radius-sm)',
        backgroundColor: 'var(--warning-tint)',
        padding: 'var(--space-3) var(--space-4)',
      }}
    >
      <p
        style={{
          fontFamily: 'var(--font-body)',
          fontSize: 'var(--text-xs)',
          fontWeight: 600,
          color: 'var(--ink)',
          margin: '0 0 var(--space-2) 0',
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
        }}
        aria-label="Informasi hanya terlihat oleh admin"
      >
        <Lock size={12} aria-hidden="true" style={{ display: 'inline', verticalAlign: 'middle', marginRight: 'var(--space-1)' }} />
        Hanya admin yang melihat ini
      </p>
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
        <Avatar src={author.avatar_url} name={author.display_name} userId={author.id} size={48} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <span
            style={{
              fontFamily: 'var(--font-body)',
              fontSize: 'var(--text-base)',
              fontWeight: 600,
              color: 'var(--ink)',
            }}
          >
            {author.display_name}
          </span>
          <span
            style={{
              fontFamily: 'var(--font-body)',
              fontSize: 'var(--text-sm)',
              color: 'var(--ink-2)',
            }}
          >
            {author.email}
          </span>
        </div>
      </div>
    </div>
  )
}

// ─── Target content summary ───────────────────────────────────────────────────

interface TargetSummaryProps {
  report: AdminReport
}

function TargetSummary({ report }: TargetSummaryProps) {
  if (report.target_type === 'story' && report.target_story) {
    const story = report.target_story
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
        <p style={labelStyle}>Cerita yang dilaporkan</p>
        <div
          style={{
            border: '2px solid var(--ink)',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: 'var(--sunken)',
            padding: 'var(--space-3) var(--space-4)',
            display: 'flex',
            flexWrap: 'wrap',
            gap: 'var(--space-3)',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <a
              href={`/cerita/${story.public_id}`}
              target="_blank"
              rel="noreferrer"
              style={{
                fontFamily: 'var(--font-body)',
                fontSize: 'var(--text-base)',
                fontWeight: 600,
                color: 'var(--link)',
                textDecoration: 'none',
              }}
            >
              {story.title}
            </a>
            <span
              style={{
                fontFamily: 'var(--font-body)',
                fontSize: 'var(--text-xs)',
                color: 'var(--ink-2)',
              }}
            >
              Diunggah {formatDateTime(story.created_at)}
            </span>
          </div>
          <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center' }}>
            <Badge
              variant="age"
              value={story.age_rating.label as '13+' | '17+' | '21+' | 'Semua Umur'}
            />
            {story.status !== 'active' && (
              <span
                style={{
                  display: 'inline-block',
                  padding: '2px 8px',
                  border: '2px solid var(--ink)',
                  borderRadius: 'var(--radius-pill)',
                  fontFamily: 'var(--font-body)',
                  fontSize: 'var(--text-xs)',
                  fontWeight: 600,
                  backgroundColor:
                    story.status === 'hidden' ? 'var(--warning-tint)' : 'var(--danger-tint)',
                  color: story.status === 'hidden' ? 'var(--warning)' : 'var(--danger)',
                }}
              >
                {story.status === 'hidden' ? 'Disembunyikan' : 'Dihapus'}
              </span>
            )}
          </div>
        </div>
      </div>
    )
  }

  if (report.target_type === 'message' && report.target_message) {
    const msg = report.target_message
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
        <p style={labelStyle}>Pesan yang dilaporkan</p>
        <div
          style={{
            border: '2px solid var(--ink)',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: 'var(--sunken)',
            padding: 'var(--space-3) var(--space-4)',
          }}
        >
          {msg.status === 'removed' ? (
            <p
              style={{
                ...bodyStyle,
                color: 'var(--ink-2)',
                fontStyle: 'italic',
              }}
            >
              Pesan ini telah dihapus oleh moderator.
            </p>
          ) : (
            <p style={bodyStyle}>{msg.body}</p>
          )}
          <p
            style={{
              fontFamily: 'var(--font-body)',
              fontSize: 'var(--text-xs)',
              color: 'var(--ink-2)',
              margin: 'var(--space-2) 0 0 0',
            }}
          >
            Dikirim {formatDateTime(msg.created_at)}
          </p>
        </div>
      </div>
    )
  }

  // Target no longer available
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
      <p style={labelStyle}>
        {report.target_type === 'story' ? 'Cerita' : 'Pesan'} yang dilaporkan
      </p>
      <p style={{ ...bodyStyle, color: 'var(--ink-2)', fontStyle: 'italic' }}>
        Konten sudah tidak tersedia.
      </p>
    </div>
  )
}

// ─── Reasons section ──────────────────────────────────────────────────────────

interface AlasanSectionProps {
  reasons: string[]
  note: string | null
}

function AlasanSection({ reasons, note }: AlasanSectionProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
      <div>
        <p style={labelStyle}>Alasan laporan</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
          {reasons.map((r) => (
            <span
              key={r}
              style={{
                display: 'inline-block',
                padding: '4px 10px',
                border: '2px solid var(--ink)',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: 'var(--sunken)',
                fontFamily: 'var(--font-body)',
                fontSize: 'var(--text-sm)',
                fontWeight: 500,
                color: 'var(--ink)',
              }}
            >
              {REASON_LABEL[r] ?? r}
            </span>
          ))}
        </div>
      </div>
      {note && (
        <div>
          <p style={labelStyle}>Catatan pelapor</p>
          <p
            style={{
              ...bodyStyle,
              border: '2px solid var(--ink)',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--sunken)',
              padding: 'var(--space-3) var(--space-4)',
            }}
          >
            {note}
          </p>
        </div>
      )}
    </div>
  )
}

// ─── Status history ───────────────────────────────────────────────────────────

interface RiwayatStatusProps {
  history: AdminReport['status_history']
  currentStatus: ReportStatus
}

function RiwayatStatus({ history, currentStatus }: RiwayatStatusProps) {
  return (
    <div>
      <p style={labelStyle}>Riwayat status</p>
      {history.length === 0 ? (
        <p style={{ ...bodyStyle, color: 'var(--ink-2)' }}>
          Dibuat dengan status{' '}
          <strong>{STATUS_LABEL[currentStatus]}</strong>.
        </p>
      ) : (
        <ol
          style={{
            margin: 0,
            padding: 0,
            listStyle: 'none',
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-2)',
          }}
        >
          {history.map((entry, i) => (
            <li
              key={i}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-2)',
                flexWrap: 'wrap',
              }}
            >
              {entry.from_status && (
                <>
                  <StatusBadge status={entry.from_status} />
                  <span
                    style={{
                      fontFamily: 'var(--font-body)',
                      fontSize: 'var(--text-sm)',
                      color: 'var(--ink-2)',
                    }}
                    aria-hidden="true"
                  >
                    →
                  </span>
                </>
              )}
              <StatusBadge status={entry.to_status} />
              <span
                style={{
                  fontFamily: 'var(--font-body)',
                  fontSize: 'var(--text-xs)',
                  color: 'var(--ink-2)',
                }}
              >
                {formatDateTime(entry.changed_at)}
              </span>
            </li>
          ))}
        </ol>
      )}
      <p
        style={{
          fontFamily: 'var(--font-body)',
          fontSize: 'var(--text-xs)',
          color: 'var(--ink-2)',
          margin: 'var(--space-3) 0 0 0',
        }}
      >
        Status tidak bisa dikembalikan ke Menunggu.
      </p>
    </div>
  )
}

// ─── Status action panel ──────────────────────────────────────────────────────

interface StatusActionProps {
  status: ReportStatus
  onUpdate: (toStatus: ReportStatus) => Promise<void>
}

function StatusActions({ status, onUpdate }: StatusActionProps) {
  const [confirmTarget, setConfirmTarget] = useState<ReportStatus | null>(null)
  const [isUpdating, setIsUpdating] = useState(false)
  const { showToast } = useToast()

  const handleConfirm = useCallback(async () => {
    if (!confirmTarget) return
    setIsUpdating(true)
    try {
      await onUpdate(confirmTarget)
      showToast({
        variant: 'success',
        message: `Status laporan diperbarui menjadi "${STATUS_LABEL[confirmTarget]}".`,
      })
    } catch {
      showToast({ variant: 'error', message: 'Gagal memperbarui status. Coba lagi.' })
    } finally {
      setIsUpdating(false)
      setConfirmTarget(null)
    }
  }, [confirmTarget, onUpdate, showToast])

  if (status === 'resolved') {
    return (
      <p style={{ ...bodyStyle, color: 'var(--ink-2)', fontStyle: 'italic' }}>
        Laporan ini sudah selesai.
      </p>
    )
  }

  return (
    <>
      <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
        {status === 'pending' && (
          <Button variant="secondary" onClick={() => setConfirmTarget('processing')}>
            Proses laporan
          </Button>
        )}
        {status === 'processing' && (
          <Button variant="primary" onClick={() => setConfirmTarget('resolved')}>
            Tandai selesai
          </Button>
        )}
      </div>

      <Modal
        open={confirmTarget !== null}
        onClose={() => !isUpdating && setConfirmTarget(null)}
        title="Konfirmasi perubahan status"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          <p style={bodyStyle}>
            Ubah status laporan menjadi{' '}
            <strong>{confirmTarget ? STATUS_LABEL[confirmTarget] : ''}</strong>?
            Status tidak bisa dikembalikan.
          </p>
          <div style={{ display: 'flex', gap: 'var(--space-3)', justifyContent: 'flex-end' }}>
            <Button
              variant="ghost"
              onClick={() => setConfirmTarget(null)}
              disabled={isUpdating}
            >
              Batal
            </Button>
            <Button
              variant="primary"
              onClick={handleConfirm}
              loading={isUpdating}
              disabled={isUpdating}
            >
              Ya, ubah status
            </Button>
          </div>
        </div>
      </Modal>
    </>
  )
}

// ─── Follow-up actions ────────────────────────────────────────────────────────

interface TindakanLanjutanProps {
  report: AdminReport
  onUpdateStoryStatus: (storyId: string, status: StoryStatus) => Promise<void>
  onUpdateMessageStatus: (messageId: string, status: MessageStatus) => Promise<void>
  onBlockUser: (userId: string, userName: string) => void
}

function TindakanLanjutan({
  report,
  onUpdateStoryStatus,
  onUpdateMessageStatus,
  onBlockUser,
}: TindakanLanjutanProps) {
  const [isUpdatingContent, setIsUpdatingContent] = useState(false)
  const { showToast } = useToast()

  const handleStoryStatus = useCallback(
    async (status: StoryStatus) => {
      if (!report.target_story) return
      setIsUpdatingContent(true)
      try {
        await onUpdateStoryStatus(report.target_story.id, status)
        showToast({ variant: 'success', message: 'Status cerita diperbarui.' })
      } catch {
        showToast({ variant: 'error', message: 'Gagal memperbarui status cerita.' })
      } finally {
        setIsUpdatingContent(false)
      }
    },
    [report.target_story, onUpdateStoryStatus, showToast]
  )

  const handleMessageStatus = useCallback(
    async (status: MessageStatus) => {
      if (!report.target_message) return
      setIsUpdatingContent(true)
      try {
        await onUpdateMessageStatus(report.target_message.id, status)
        showToast({ variant: 'success', message: 'Status pesan diperbarui.' })
      } catch {
        showToast({ variant: 'error', message: 'Gagal memperbarui status pesan.' })
      } finally {
        setIsUpdatingContent(false)
      }
    },
    [report.target_message, onUpdateMessageStatus, showToast]
  )

  const hasStoryActions =
    report.target_type === 'story' &&
    report.target_story &&
    report.target_story.status === 'active'

  const hasMessageActions =
    report.target_type === 'message' &&
    report.target_message &&
    report.target_message.status === 'active'

  if (!hasStoryActions && !hasMessageActions) return null

  const storyOptions: StoryStatus[] = ['hidden', 'removed']

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
      <p style={labelStyle}>Tindakan lanjutan</p>

      {/* Story actions */}
      {hasStoryActions && report.target_story && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
          {storyOptions.map((s) => (
            <Button
              key={s}
              variant={s === 'removed' ? 'danger' : 'secondary'}
              onClick={() => handleStoryStatus(s)}
              disabled={isUpdatingContent}
              loading={isUpdatingContent}
            >
              {STORY_STATUS_LABEL[s]} cerita
            </Button>
          ))}
        </div>
      )}

      {/* Message actions */}
      {hasMessageActions && report.target_message && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
          <Button
            variant="danger"
            onClick={() => handleMessageStatus('removed')}
            disabled={isUpdatingContent}
            loading={isUpdatingContent}
          >
            Hapus pesan
          </Button>
        </div>
      )}

      {/* Block user — author of the reported content */}
      {report.target_author.id && report.target_author.id !== '' && (
        <div style={{ marginTop: 'var(--space-1)' }}>
          <Button
            variant="danger"
            onClick={() =>
              onBlockUser(report.target_author.id, report.target_author.display_name)
            }
          >
            Blokir pengguna ini
          </Button>
        </div>
      )}
    </div>
  )
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

export function DetailLaporanSkeleton() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
      <Skeleton height={32} width="40%" />
      <Skeleton height={120} width="100%" />
      <Skeleton height={80} width="100%" />
      <Skeleton height={60} width="100%" />
      <Skeleton height={40} width="30%" />
    </div>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

export interface DetailLaporanProps {
  report: AdminReport
  onUpdateReportStatus: (toStatus: ReportStatus) => Promise<void>
  onUpdateStoryStatus: (storyId: string, status: StoryStatus) => Promise<void>
  onUpdateMessageStatus: (messageId: string, status: MessageStatus) => Promise<void>
  /** Opens ModalBlokir for the target author */
  onBlockUser: (userId: string, userName: string) => void
}

export function DetailLaporan({
  report,
  onUpdateReportStatus,
  onUpdateStoryStatus,
  onUpdateMessageStatus,
  onBlockUser,
}: DetailLaporanProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
      {/* Header: title + current status */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 'var(--space-3)',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <h1
          style={{
            fontFamily: 'var(--font-heading)',
            fontSize: 'var(--text-2xl)',
            fontWeight: 700,
            color: 'var(--ink)',
            margin: 0,
          }}
        >
          Detail Laporan
        </h1>
        <StatusBadge status={report.status} />
      </div>

      {/* Reporter info */}
      <section aria-labelledby="pelapor-heading" style={sectionStyle}>
        <h2
          id="pelapor-heading"
          style={{
            fontFamily: 'var(--font-heading)',
            fontSize: 'var(--text-lg)',
            fontWeight: 700,
            color: 'var(--ink)',
            margin: '0 0 var(--space-3) 0',
          }}
        >
          Pelapor
        </h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
          <Avatar
            src={report.reporter.avatar_url}
            name={report.reporter.display_name}
            userId={report.reporter_id}
            size={32}
          />
          <span style={bodyStyle}>{report.reporter.display_name}</span>
          <span
            style={{
              fontFamily: 'var(--font-body)',
              fontSize: 'var(--text-xs)',
              color: 'var(--ink-2)',
            }}
          >
            {formatDateTime(report.created_at)}
          </span>
        </div>
      </section>

      {/* Target author — admin only identity */}
      <section aria-labelledby="target-author-heading" style={sectionStyle}>
        <h2
          id="target-author-heading"
          style={{
            fontFamily: 'var(--font-heading)',
            fontSize: 'var(--text-lg)',
            fontWeight: 700,
            color: 'var(--ink)',
            margin: '0 0 var(--space-3) 0',
          }}
        >
          Identitas pemilik konten
        </h2>
        <AdminOnlyAuthor author={report.target_author} />
      </section>

      {/* Target content */}
      <section aria-labelledby="target-content-heading" style={sectionStyle}>
        <h2
          id="target-content-heading"
          style={{
            fontFamily: 'var(--font-heading)',
            fontSize: 'var(--text-lg)',
            fontWeight: 700,
            color: 'var(--ink)',
            margin: '0 0 var(--space-3) 0',
          }}
        >
          Konten yang dilaporkan
        </h2>
        <TargetSummary report={report} />
      </section>

      {/* Reasons + note */}
      <section aria-labelledby="alasan-heading" style={sectionStyle}>
        <h2
          id="alasan-heading"
          style={{
            fontFamily: 'var(--font-heading)',
            fontSize: 'var(--text-lg)',
            fontWeight: 700,
            color: 'var(--ink)',
            margin: '0 0 var(--space-3) 0',
          }}
        >
          Alasan &amp; catatan
        </h2>
        <AlasanSection reasons={report.reasons} note={report.note} />
      </section>

      {/* Status history */}
      <section aria-labelledby="riwayat-heading" style={sectionStyle}>
        <h2
          id="riwayat-heading"
          style={{
            fontFamily: 'var(--font-heading)',
            fontSize: 'var(--text-lg)',
            fontWeight: 700,
            color: 'var(--ink)',
            margin: '0 0 var(--space-3) 0',
          }}
        >
          Riwayat status
        </h2>
        <RiwayatStatus history={report.status_history} currentStatus={report.status} />
      </section>

      {/* Status actions */}
      <section aria-labelledby="aksi-status-heading" style={sectionStyle}>
        <h2
          id="aksi-status-heading"
          style={{
            fontFamily: 'var(--font-heading)',
            fontSize: 'var(--text-lg)',
            fontWeight: 700,
            color: 'var(--ink)',
            margin: '0 0 var(--space-3) 0',
          }}
        >
          Ubah status laporan
        </h2>
        <StatusActions status={report.status} onUpdate={onUpdateReportStatus} />
      </section>

      {/* Follow-up actions */}
      <section aria-labelledby="tindakan-heading" style={sectionStyle}>
        <h2
          id="tindakan-heading"
          style={{
            fontFamily: 'var(--font-heading)',
            fontSize: 'var(--text-lg)',
            fontWeight: 700,
            color: 'var(--ink)',
            margin: '0 0 var(--space-3) 0',
          }}
        >
          Tindakan lanjutan
        </h2>
        <TindakanLanjutan
          report={report}
          onUpdateStoryStatus={onUpdateStoryStatus}
          onUpdateMessageStatus={onUpdateMessageStatus}
          onBlockUser={onBlockUser}
        />
      </section>
    </div>
  )
}

export default DetailLaporan
