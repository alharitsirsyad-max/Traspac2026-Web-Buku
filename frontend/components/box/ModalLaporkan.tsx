'use client'

import { useState } from 'react'
import Modal from '@/components/ui/Modal'
import Button from '@/components/ui/Button'
import KartuPilih from '@/components/ui/KartuPilih'
import Textarea from '@/components/ui/Textarea'
import { useToast } from '@/components/ui/ToastProvider'
import { api } from '@/lib/api'
import type { ReportTargetType, ReportReason, ReportReasonsItem } from '@/types/api'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface ModalLaporkanProps {
  /** Controls whether the modal is visible. */
  open: boolean
  /** Called when the user closes the modal. */
  onClose: () => void
  /** Whether this report targets a story or a message. */
  targetType: ReportTargetType
  /** ID of the target (story id or message id). */
  targetId: string
  /** List of reasons fetched from GET /report-reasons, passed in from parent. */
  reasons: ReportReasonsItem[]
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const MAX_NOTE_LENGTH = 1000

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function ModalLaporkan({
  open,
  onClose,
  targetType,
  targetId,
  reasons,
}: ModalLaporkanProps) {
  const { toast } = useToast()
  const [selectedReasons, setSelectedReasons] = useState<ReportReason[]>([])
  const [note, setNote] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const title = targetType === 'story' ? 'Laporkan cerita' : 'Laporkan pesan'
  const hasOther = selectedReasons.includes('other')
  const isNoteRequiredAndEmpty = hasOther && note.trim().length === 0
  const canSubmit = selectedReasons.length > 0 && !isNoteRequiredAndEmpty

  function toggleReason(code: ReportReason) {
    setSelectedReasons((prev) =>
      prev.includes(code) ? prev.filter((r) => r !== code) : [...prev, code],
    )
  }

  function handleClose() {
    setSelectedReasons([])
    setNote('')
    onClose()
  }

  async function handleSubmit() {
    if (!canSubmit || isSubmitting) return
    setIsSubmitting(true)
    try {
      await api.post('/reports', {
        target_type: targetType,
        target_id: targetId,
        reasons: selectedReasons,
        note: note.trim() || undefined,
      })
      toast('Laporan terkirim. Kamu akan dapat kabar saat statusnya berubah.', 'success')
      handleClose()
    } catch (err) {
      const statusCode = (err as { statusCode?: number })?.statusCode
      if (statusCode === 409) {
        toast('Kamu sudah melaporkan ini.', 'error')
        handleClose()
      } else {
        toast('Gagal mengirim laporan. Coba lagi.', 'error')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const footer = (
    <Button
      variant="danger"
      disabled={!canSubmit}
      disabledReason="Pilih setidaknya satu alasan"
      loading={isSubmitting}
      onClick={handleSubmit}
    >
      Laporkan
    </Button>
  )

  return (
    <Modal open={open} onClose={handleClose} title={title} footer={footer} size="sm">
      {/* Reason checklist */}
      <div
        role="group"
        aria-label="Alasan laporan"
        style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}
      >
        {reasons.map((reason) => (
          <KartuPilih
            key={reason.code}
            label={reason.label}
            value={reason.code}
            checked={selectedReasons.includes(reason.code)}
            onChange={(val) => toggleReason(val as ReportReason)}
            mode="checkbox"
          />
        ))}
      </div>

      {/* Note textarea — always shown, required only when "other" is selected */}
      <div style={{ marginTop: 'var(--space-4)' }}>
        <Textarea
          label="Catatan"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={MAX_NOTE_LENGTH}
          rows={4}
          placeholder={hasOther ? 'Jelaskan alasanmu (wajib)' : 'Tambahkan catatan (opsional)'}
          error={isNoteRequiredAndEmpty ? 'Catatan wajib diisi jika memilih "Lainnya"' : undefined}
        />
      </div>
    </Modal>
  )
}

export type { ModalLaporkanProps }
