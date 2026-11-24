'use client'

import { useState } from 'react'
import StarRating from '@/components/ui/StarRating'
import KartuPilih from '@/components/ui/KartuPilih'
import Banner from '@/components/ui/Banner'
import Textarea from '@/components/ui/Textarea'
import Modal from '@/components/ui/Modal'
import Button from '@/components/ui/Button'
import { useToast } from '@/components/ui/ToastProvider'
import { api, isAppError } from '@/lib/api'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface PanelPenilaianProps {
  /** Story public ID used in the POST endpoint. */
  publicId: string
  /** Reviewer's display name, shown in the confirmation dialog. */
  userDisplayName: string
  /** Called after a successful review submission — parent should transition to Keadaan B. */
  onReviewSubmitted: () => void
  /**
   * Keadaan B — user has already submitted a review.
   * When true, the panel shows the message-sending UI instead of the review form.
   */
  hasReview?: boolean
  /** Existing star rating (1–5). Required when hasReview is true. */
  existingRating?: number
  /** Whether the existing review was posted anonymously. Required when hasReview is true. */
  existingIsAnonymous?: boolean
  /** Anon number assigned to this user in this box (e.g. 7 → "Anonim #7"). null when named. */
  anonNumber?: number | null
  /**
   * Keadaan C — the logged-in user is the story's author.
   * When true, the panel shows only the helper text, no form elements.
   */
  isPenulis?: boolean
  /**
   * Keadaan D — the logged-in user has role "admin".
   * When true, the panel shows the same form as Keadaan A or B depending on hasReview.
   */
  isAdmin?: boolean
}

type IdentityChoice = 'named' | 'anonymous'

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const LOCKED_BANNER_TEXT =
  'Pilihan ini terkunci. Kalau kamu pilih anonim, kamu akan tetap anonim di box ini. Kalau pilih tampil dengan nama, kamu akan tetap tampil dengan nama.'

const MAX_PESAN_LENGTH = 500
const MAX_MESSAGE_LENGTH = 2000

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function PanelPenilaian({
  publicId,
  userDisplayName,
  onReviewSubmitted,
  hasReview = false,
  existingRating = 0,
  existingIsAnonymous = false,
  anonNumber = null,
  isPenulis = false,
  isAdmin = false,
}: PanelPenilaianProps) {
  const { toast } = useToast()

  // Keadaan A state
  const [rating, setRating] = useState<number>(0)
  const [identityChoice, setIdentityChoice] = useState<IdentityChoice | null>(null)
  const [pesan, setPesan] = useState<string>('')
  const [showConfirmDialog, setShowConfirmDialog] = useState<boolean>(false)
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)

  // Keadaan B state
  const [messagePesan, setMessagePesan] = useState<string>('')
  const [isSendingMessage, setIsSendingMessage] = useState<boolean>(false)
  // Allow switching back to State A if REVIEW_REQUIRED is returned
  const [forceStateA, setForceStateA] = useState<boolean>(false)

  // Determine which state to show
  // Priority: C (penulis) > A/B/D (everyone else; admin is treated like a regular user)
  const isStateC = isPenulis
  const isStateB = !isStateC && hasReview && !forceStateA

  // ----- Derived state --------------------------------------------------

  const canSubmit = rating > 0 && identityChoice !== null
  const isAnonymous = identityChoice === 'anonymous'
  const confirmName = isAnonymous ? 'Anonim' : userDisplayName

  // ----- Handlers (Keadaan A) -------------------------------------------

  const handleIdentityChange = (value: string) => {
    if (value === 'named' || value === 'anonymous') {
      setIdentityChoice(value)
    }
  }

  const handleSubmitClick = () => {
    if (!canSubmit) return
    setShowConfirmDialog(true)
  }

  const handleConfirm = async () => {
    if (!canSubmit) return
    setIsSubmitting(true)
    try {
      await api.post(`/stories/${publicId}/reviews`, {
        rating,
        is_anonymous: isAnonymous,
        ...(pesan.trim() ? { message: pesan.trim() } : {}),
      })
      setShowConfirmDialog(false)
      toast('Penilaianmu terkirim', 'success')
      onReviewSubmitted()
    } catch {
      toast('Gagal mengirim penilaian. Coba lagi.', 'error')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCancelDialog = () => {
    if (!isSubmitting) setShowConfirmDialog(false)
  }

  // ----- Handlers (Keadaan B) -------------------------------------------

  const handleSendMessage = async () => {
    const trimmed = messagePesan.trim()
    if (!trimmed) return
    setIsSendingMessage(true)
    try {
      await api.post(`/stories/${publicId}/messages`, { body: trimmed })
      setMessagePesan('')
      toast('Pesan terkirim', 'success')
    } catch (err) {
      if (isAppError(err) && err.code === 'REVIEW_REQUIRED') {
        setForceStateA(true)
      } else {
        toast('Gagal mengirim pesan. Coba lagi.', 'error')
      }
    } finally {
      setIsSendingMessage(false)
    }
  }

  // ----- Render ---------------------------------------------------------

  return (
    <section
      aria-label="Panel penilaian"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-5)',
      }}
    >
      {isStateC ? (
        // ----------------------------------------------------------------
        // Keadaan C — logged-in user is the story's author
        // ----------------------------------------------------------------
        <p
          style={{
            fontFamily: 'var(--font-body)',
            fontSize: 'var(--text-sm)',
            color: 'var(--ink-2)',
            margin: 0,
          }}
        >
          Kamu bisa membalas pesan pembaca
        </p>
      ) : isStateB ? (
        // ----------------------------------------------------------------
        // Keadaan B — user has already reviewed
        // ----------------------------------------------------------------
        <>
          {/* Readonly star row */}
          <div>
            <StarRating value={existingRating} readOnly size="display" />
          </div>

          {/* Locked identity stamp */}
          <p
            style={{
              fontFamily: 'var(--font-body)',
              fontSize: 'var(--text-sm)',
              color: 'var(--ink-2)',
              margin: 0,
            }}
          >
            Kamu tampil sebagai{' '}
            <strong>
              {existingIsAnonymous ? `Anonim #${anonNumber}` : 'tampil dengan namamu'}
            </strong>{' '}
            · terkunci
          </p>

          {/* Textarea for message */}
          <Textarea
            label="Pesan"
            value={messagePesan}
            onChange={(e) => setMessagePesan(e.target.value)}
            maxLength={MAX_MESSAGE_LENGTH}
            rows={4}
            placeholder="Tulis pesanmu..."
            disabled={isSendingMessage}
          />

          {/* Send button */}
          <Button
            variant="primary"
            disabled={!messagePesan.trim() || isSendingMessage}
            loading={isSendingMessage}
            onClick={handleSendMessage}
          >
            Kirim pesan
          </Button>
        </>
      ) : (
        // ----------------------------------------------------------------
        // Keadaan A — user has not yet reviewed
        // ----------------------------------------------------------------
        <>
          {/* Title */}
          <h2
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 'var(--text-xl)',
              fontWeight: 700,
              color: 'var(--ink)',
              margin: 0,
            }}
          >
            Bagaimana ceritanya?
          </h2>

          {/* Star rating */}
          <div>
            <StarRating value={rating} onChange={setRating} size="form" />
          </div>

          {/* Identity selection */}
          <fieldset
            style={{
              border: 'none',
              padding: 0,
              margin: 0,
              display: 'flex',
              flexDirection: 'column',
              gap: 'var(--space-3)',
            }}
          >
            <legend
              style={{
                fontFamily: 'var(--font-body)',
                fontSize: 'var(--text-sm)',
                fontWeight: 600,
                color: 'var(--ink)',
                marginBottom: 'var(--space-2)',
              }}
            >
              Tampil sebagai
            </legend>

            <KartuPilih
              name="identity"
              label={userDisplayName}
              description="Tampil dengan namamu"
              value="named"
              checked={identityChoice === 'named'}
              onChange={handleIdentityChange}
              mode="radio"
            />

            <KartuPilih
              name="identity"
              label="Anonim"
              description="Sembunyikan identitasmu"
              value="anonymous"
              checked={identityChoice === 'anonymous'}
              onChange={handleIdentityChange}
              mode="radio"
            />
          </fieldset>

          {/* Locked warning banner — always visible, no close button */}
          <Banner variant="warning">{LOCKED_BANNER_TEXT}</Banner>

          {/* Optional message */}
          <Textarea
            label="Pesan (opsional)"
            value={pesan}
            onChange={(e) => setPesan(e.target.value)}
            maxLength={MAX_PESAN_LENGTH}
            rows={4}
            placeholder="Tulis pesanmu..."
          />

          {/* Submit */}
          <Button
            variant="primary"
            disabled={!canSubmit}
            disabledReason="Pilih bintang dan identitas terlebih dahulu"
            onClick={handleSubmitClick}
          >
            Kirim penilaian
          </Button>

          {/* Confirmation dialog */}
          <Modal
            open={showConfirmDialog}
            onClose={handleCancelDialog}
            title="Konfirmasi penilaian"
            size="sm"
            footer={
              <>
                <Button
                  variant="secondary"
                  onClick={handleCancelDialog}
                  disabled={isSubmitting}
                >
                  Batal
                </Button>
                <Button
                  variant="primary"
                  onClick={handleConfirm}
                  loading={isSubmitting}
                >
                  Ya, kirim
                </Button>
              </>
            }
          >
            <p
              style={{
                fontFamily: 'var(--font-body)',
                fontSize: 'var(--text-base)',
                color: 'var(--ink)',
                margin: 0,
              }}
            >
              Kirim sebagai <strong>{confirmName}</strong>? Pilihan ini tidak bisa
              diubah di box ini.
            </p>
          </Modal>
        </>
      )}
    </section>
  )
}

export type { PanelPenilaianProps }
