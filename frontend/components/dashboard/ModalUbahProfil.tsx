'use client'

import { useRef, useState } from 'react'
import Modal from '@/components/ui/Modal'
import Input from '@/components/ui/Input'
import Textarea from '@/components/ui/Textarea'
import Button from '@/components/ui/Button'
import Avatar from '@/components/ui/Avatar'
import { useToast } from '@/components/ui/ToastProvider'
import { api, AppError } from '@/lib/api'
import type { AvatarUploadUrlResponse } from '@/types/api'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface ModalUbahProfilProps {
  open: boolean
  onClose: () => void
  initialName: string
  initialBio: string
  currentAvatarUrl: string | null
  userId: string
  /** Called after everything is saved successfully. */
  onSaved: () => void
}

// ---------------------------------------------------------------------------
// Validation helpers
// ---------------------------------------------------------------------------

function validateName(value: string): string | undefined {
  const trimmed = value.trim()
  if (trimmed.length < 2) return 'Nama minimal 2 karakter'
  if (trimmed.length > 50) return 'Nama maksimal 50 karakter'
  return undefined
}

// ---------------------------------------------------------------------------
// Upload helpers
// ---------------------------------------------------------------------------

/**
 * Upload an avatar file using the presigned flow:
 * 1. POST /me/avatar/upload-url → { presigned_url, key }
 * 2. PUT to R2 presigned URL with the raw file body
 * 3. POST /me/avatar with { key }
 *
 * The AbortController signal is forwarded to the PUT request so cancelling
 * the modal mid-upload aborts the in-flight network request cleanly.
 */
async function uploadAvatar(file: File, signal: AbortSignal): Promise<void> {
  // Step 1: Get presigned URL
  const urlRes = await api.post<AvatarUploadUrlResponse>('/me/avatar/upload-url', {
    filename: file.name,
    content_type: file.type,
  })
  const { presigned_url, key } = urlRes.data

  // Step 2: PUT file bytes directly to R2 (bypasses api wrapper — no JSON, no credentials)
  const putRes = await fetch(presigned_url, {
    method: 'PUT',
    body: file,
    headers: { 'Content-Type': file.type },
    signal,
  })
  if (!putRes.ok) {
    throw new Error(`Upload gagal (status ${putRes.status})`)
  }

  // Step 3: Confirm avatar with backend
  await api.post('/me/avatar', { key })
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function ModalUbahProfil({
  open,
  onClose,
  initialName,
  initialBio,
  currentAvatarUrl,
  userId,
  onSaved,
}: ModalUbahProfilProps) {
  const { toast } = useToast()

  const [name, setName] = useState(initialName)
  const [bio, setBio] = useState(initialBio)
  const [nameError, setNameError] = useState<string | undefined>()

  // Avatar preview state (local object URL before saving)
  const [previewFile, setPreviewFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)

  const [isSaving, setIsSaving] = useState(false)
  const abortRef = useRef<AbortController | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // ── Reset state when modal opens/closes ───────────────────────────────────
  function handleClose() {
    // Abort any in-flight PUT to R2
    abortRef.current?.abort()
    abortRef.current = null

    // Revoke the preview object URL to free memory
    if (previewUrl != null) {
      URL.revokeObjectURL(previewUrl)
    }

    setName(initialName)
    setBio(initialBio)
    setNameError(undefined)
    setPreviewFile(null)
    setPreviewUrl(null)
    setIsSaving(false)

    onClose()
  }

  // ── File picker handler ───────────────────────────────────────────────────
  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file == null) return

    // Revoke previous preview URL before creating a new one
    if (previewUrl != null) {
      URL.revokeObjectURL(previewUrl)
    }

    const objectUrl = URL.createObjectURL(file)
    setPreviewFile(file)
    setPreviewUrl(objectUrl)

    // Reset file input so the same file can be re-selected
    e.target.value = ''
  }

  // ── Save handler ──────────────────────────────────────────────────────────
  async function handleSave() {
    const error = validateName(name)
    if (error != null) {
      setNameError(error)
      return
    }
    setNameError(undefined)

    setIsSaving(true)
    abortRef.current = new AbortController()
    const { signal } = abortRef.current

    try {
      // Upload new avatar first (if one was picked)
      if (previewFile != null) {
        await uploadAvatar(previewFile, signal)
      }

      // If aborted mid-upload, do NOT proceed to PATCH profile
      if (signal.aborted) return

      // Save name + bio
      await api.patch('/me/profile', {
        display_name: name.trim(),
        bio: bio.trim(),
      })

      // Clean up preview URL
      if (previewUrl != null) {
        URL.revokeObjectURL(previewUrl)
      }

      toast('Profil diperbarui.', 'success')
      onSaved()
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        // Cancelled by the user — silent
        return
      }
      const message =
        err instanceof AppError ? err.message : 'Gagal menyimpan profil. Coba lagi.'
      toast(message, 'error')
    } finally {
      setIsSaving(false)
      abortRef.current = null
    }
  }

  // ── Avatar to display (preview > current) ─────────────────────────────────
  const displayAvatarSrc = previewUrl ?? currentAvatarUrl

  // ── Footer ────────────────────────────────────────────────────────────────
  const footer = (
    <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
      <Button variant="ghost" onClick={handleClose} disabled={isSaving}>
        Batal
      </Button>
      <Button variant="primary" onClick={handleSave} loading={isSaving}>
        Simpan
      </Button>
    </div>
  )

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Ubah profil"
      footer={footer}
      closeOnEsc={!isSaving}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
        {/* Avatar preview + upload button */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--space-4)',
          }}
        >
          {/* Round preview (96px avatar already renders round via border-radius) */}
          <Avatar
            src={displayAvatarSrc}
            name={name || initialName}
            userId={userId}
            size={96}
          />

          <div>
            <Button
              variant="secondary"
              onClick={() => fileInputRef.current?.click()}
              disabled={isSaving}
            >
              Pilih foto
            </Button>
            {previewFile != null && (
              <p
                style={{
                  marginTop: 'var(--space-2)',
                  fontSize: 'var(--text-xs)',
                  color: 'var(--ink-3)',
                }}
              >
                {previewFile.name}
              </p>
            )}
            {/* Hidden file input */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              aria-label="Upload foto profil"
              style={{ display: 'none' }}
              onChange={handleFileChange}
            />
          </div>
        </div>

        {/* Display name */}
        <Input
          label="Nama tampilan"
          value={name}
          onChange={(e) => {
            setName(e.target.value)
            if (nameError != null) setNameError(validateName(e.target.value))
          }}
          maxLength={50}
          error={nameError}
          disabled={isSaving}
        />

        {/* Bio */}
        <Textarea
          label="Bio"
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          maxLength={500}
          rows={4}
          placeholder="Ceritakan sedikit tentang dirimu"
          disabled={isSaving}
        />
      </div>
    </Modal>
  )
}

export type { ModalUbahProfilProps }
