'use client'

/**
 * components/admin/ModalBlokir.tsx
 *
 * Requirements: 16.8–16.10
 * - KartuPilih jenis blokir (Sementara / Permanen)
 * - Durasi jam dengan pintasan (hanya untuk Sementara)
 * - Textarea alasan (5–1000 karakter, penghitung)
 * - KartuPilih masa peringatan (30 menit / 1 jam)
 * - Pratinjau waktu efektif
 * - POST /admin/users/:id/sanctions
 */

import { useState, useCallback, useMemo } from 'react'
import Modal from '@/components/ui/Modal'
import KartuPilih from '@/components/ui/KartuPilih'
import Textarea from '@/components/ui/Textarea'
import Button from '@/components/ui/Button'
import { useToast } from '@/components/ui/ToastProvider'
import api from '@/lib/api'

// ─── Types ────────────────────────────────────────────────────────────────────

type JenisBlokir = 'temporary' | 'permanent'
type WarningMinutes = 30 | 60

interface ModalBlokirProps {
  userId: string
  userName: string
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

interface SanctionPayload {
  type: JenisBlokir
  duration_hours?: number
  reason: string
  warning_minutes: WarningMinutes
}

// ─── Constants ────────────────────────────────────────────────────────────────

const DURATION_SHORTCUTS: readonly number[] = [6, 12, 24, 72, 168]

const LABEL_STYLE: React.CSSProperties = {
  fontFamily: 'var(--font-body)',
  fontSize: 'var(--text-sm)',
  fontWeight: 600,
  color: 'var(--ink)',
}

const SECTION_STYLE: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 'var(--space-3)',
}

const ROW_STYLE: React.CSSProperties = {
  display: 'flex',
  gap: 'var(--space-2)',
}

const PREVIEW_STYLE: React.CSSProperties = {
  padding: 'var(--space-3) var(--space-4)',
  background: 'var(--sunken)',
  border: 'var(--border)',
  borderRadius: 'var(--radius-sm)',
  fontFamily: 'var(--font-body)',
  fontSize: 'var(--text-sm)',
  color: 'var(--ink-2)',
}

const INPUT_STYLE: React.CSSProperties = {
  width: '100%',
  fontFamily: 'var(--font-body)',
  fontSize: 'var(--text-base)',
  color: 'var(--ink)',
  background: 'var(--surface)',
  border: '2px solid var(--ink)',
  borderRadius: 'var(--radius-sm)',
  padding: 'var(--space-2) var(--space-3)',
  height: '44px',
  boxSizing: 'border-box',
}

// ─── Helper ───────────────────────────────────────────────────────────────────

function formatEffectiveAt(warningMinutes: WarningMinutes | null): string {
  if (warningMinutes === null) return '—'
  const effectiveAt = new Date(Date.now() + warningMinutes * 60 * 1000)
  return effectiveAt.toLocaleString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

// ─── Component ────────────────────────────────────────────────────────────────

function ModalBlokir({ userId, userName, isOpen, onClose, onSuccess }: ModalBlokirProps): React.ReactElement {
  const { toast } = useToast()

  const [jenis, setJenis] = useState<JenisBlokir | null>(null)
  const [durasiJam, setDurasiJam] = useState<string>('')
  const [alasan, setAlasan] = useState<string>('')
  const [warningMinutes, setWarningMinutes] = useState<WarningMinutes | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const isTemporary = jenis === 'temporary'
  const durasiValid = !isTemporary || (durasiJam !== '' && Number(durasiJam) > 0)
  const alasanValid = alasan.trim().length >= 5

  const isSubmitDisabled =
    jenis === null ||
    !alasanValid ||
    warningMinutes === null ||
    !durasiValid ||
    isSubmitting

  const disabledReason = useMemo(() => {
    if (jenis === null) return 'Pilih jenis blokir terlebih dahulu'
    if (isTemporary && !durasiValid) return 'Masukkan durasi blokir'
    if (!alasanValid) return 'Alasan minimal 5 karakter'
    if (warningMinutes === null) return 'Pilih masa peringatan'
    return undefined
  }, [jenis, isTemporary, durasiValid, alasanValid, warningMinutes])

  const effectiveAtPreview = useMemo(() => formatEffectiveAt(warningMinutes), [warningMinutes])

  const handleSubmit = useCallback(async () => {
    if (jenis === null || warningMinutes === null) return

    const payload: SanctionPayload = {
      type: jenis,
      reason: alasan.trim(),
      warning_minutes: warningMinutes,
    }
    if (isTemporary) {
      payload.duration_hours = Number(durasiJam)
    }

    setIsSubmitting(true)
    try {
      await api.post(`/admin/users/${userId}/sanctions`, payload)
      toast('Peringatan dikirim dan blokir dijadwalkan.', 'success')
      onSuccess()
      onClose()
    } catch {
      toast('Gagal menjadwalkan blokir. Coba lagi.', 'error')
    } finally {
      setIsSubmitting(false)
    }
  }, [jenis, warningMinutes, alasan, isTemporary, durasiJam, userId, toast, onSuccess, onClose])

  const handleClose = useCallback(() => {
    if (isSubmitting) return
    onClose()
  }, [isSubmitting, onClose])

  const footer = (
    <Button
      variant="danger"
      disabled={isSubmitDisabled}
      disabledReason={disabledReason}
      loading={isSubmitting}
      onClick={handleSubmit}
    >
      Kirim peringatan &amp; jadwalkan blokir
    </Button>
  )

  return (
    <Modal
      open={isOpen}
      onClose={handleClose}
      title={`Blokir ${userName}`}
      footer={footer}
      closeOnEsc={!isSubmitting}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>

        {/* ── Jenis blokir ── */}
        <div style={SECTION_STYLE}>
          <span style={LABEL_STYLE}>Jenis blokir</span>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
            <KartuPilih
              label="Sementara"
              description="Pengguna diblokir untuk jangka waktu tertentu."
              value="temporary"
              checked={jenis === 'temporary'}
              onChange={(v) => setJenis(v as JenisBlokir)}
              mode="radio"
              name="jenis-blokir"
            />
            <KartuPilih
              label="Permanen"
              description="Pengguna diblokir selamanya."
              value="permanent"
              checked={jenis === 'permanent'}
              onChange={(v) => setJenis(v as JenisBlokir)}
              mode="radio"
              name="jenis-blokir"
            />
          </div>
        </div>

        {/* ── Durasi (hanya sementara) ── */}
        {isTemporary && (
          <div style={SECTION_STYLE}>
            <label htmlFor="durasi-input" style={LABEL_STYLE}>
              Durasi (jam)
            </label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
              {/* Shortcut buttons */}
              <div style={ROW_STYLE} role="group" aria-label="Pintasan durasi">
                {DURATION_SHORTCUTS.map((jam) => (
                  <button
                    key={jam}
                    type="button"
                    className="btn-secondary"
                    style={{ flex: 1, fontSize: 'var(--text-sm)', padding: '0 var(--space-2)', height: '36px' }}
                    onClick={() => setDurasiJam(String(jam))}
                    aria-pressed={durasiJam === String(jam)}
                  >
                    {jam}j
                  </button>
                ))}
              </div>
              {/* Custom number input */}
              <input
                id="durasi-input"
                type="number"
                min={1}
                max={8760}
                value={durasiJam}
                onChange={(e) => setDurasiJam(e.target.value)}
                placeholder="Atau masukkan angka lain…"
                style={INPUT_STYLE}
                aria-label="Durasi blokir dalam jam"
              />
            </div>
          </div>
        )}

        {/* ── Alasan ── */}
        <Textarea
          label="Alasan blokir"
          value={alasan}
          onChange={(e) => setAlasan(e.target.value)}
          maxLength={1000}
          minLength={5}
          rows={4}
          placeholder="Jelaskan alasan blokir (minimal 5 karakter)…"
          error={alasan.length > 0 && alasan.trim().length < 5 ? 'Alasan minimal 5 karakter' : undefined}
        />

        {/* ── Masa peringatan ── */}
        <div style={SECTION_STYLE}>
          <span style={LABEL_STYLE}>Masa peringatan</span>
          <p style={{ margin: 0, fontSize: 'var(--text-sm)', color: 'var(--ink-2)', fontFamily: 'var(--font-body)' }}>
            Pengguna akan menerima notifikasi peringatan sebelum blokir berlaku.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
            <KartuPilih
              label="30 menit"
              value="30"
              checked={warningMinutes === 30}
              onChange={() => setWarningMinutes(30)}
              mode="radio"
              name="warning-period"
            />
            <KartuPilih
              label="1 jam"
              value="60"
              checked={warningMinutes === 60}
              onChange={() => setWarningMinutes(60)}
              mode="radio"
              name="warning-period"
            />
          </div>
        </div>

        {/* ── Pratinjau waktu efektif ── */}
        <div style={PREVIEW_STYLE} aria-live="polite">
          <strong style={{ fontFamily: 'var(--font-body)', color: 'var(--ink)' }}>
            Blokir berlaku:{' '}
          </strong>
          <span data-testid="effective-at-preview">{effectiveAtPreview}</span>
        </div>

      </div>
    </Modal>
  )
}

export default ModalBlokir
export type { ModalBlokirProps }
