'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Copy, ExternalLink, Upload, FileText } from 'lucide-react'
import Modal from '@/components/ui/Modal'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import KartuPilih from '@/components/ui/KartuPilih'
import ChipGenre from '@/components/ui/ChipGenre'
import ProgressBar from '@/components/ui/ProgressBar'
import { useToast } from '@/components/ui/ToastProvider'
import { api, AppError } from '@/lib/api'
import type { Genre, UploadUrlResponse } from '@/types/api'

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const AGE_RATINGS = [
  { value: '1', label: 'Semua Umur', description: 'Cocok untuk semua usia' },
  { value: '2', label: '13+', description: 'Remaja ke atas' },
  { value: '3', label: '17+', description: 'Remaja 17 tahun ke atas' },
  { value: '4', label: '21+', description: 'Dewasa saja' },
] as const

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024 // 10 MB
const MAX_GENRES = 5

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type UploadPhase = 'idle' | 'preparing' | 'uploading' | 'saving' | 'done'
type MobileStep = 1 | 2 | 3

type TampilSebagai = 'nama' | 'anonim'

interface ModalUnggahProps {
  open: boolean
  onClose: () => void
  /** Called after successful upload so parent can refresh story list. */
  onUploaded?: () => void
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function validateJudul(value: string): string | undefined {
  const trimmed = value.trim()
  if (trimmed.length < 3) return 'Judul minimal 3 karakter'
  if (trimmed.length > 150) return 'Judul maksimal 150 karakter'
  return undefined
}

function validateFile(file: File | null): string | undefined {
  if (file == null) return 'Pilih berkas PDF'
  if (file.type !== 'application/pdf') return 'Berkas harus PDF'
  if (file.size > MAX_FILE_SIZE_BYTES) return 'Ukuran melebihi 10 MB'
  return undefined
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

interface UploadStoryOptions {
  file: File
  title: string
  isAnonymous: boolean
  genreIds: number[]
  ageRatingId: number
  signal: AbortSignal
  onPreparing: () => void
  onUploading: (pct: number) => void
  onSaving: () => void
}

/**
 * Full 3-phase upload flow:
 * 1. POST /stories/upload-url  → presigned_url + upload_token
 * 2. PUT file to R2 (with XHR for progress)
 * 3. POST /stories (confirm + metadata) → public_id
 */
async function uploadStory(opts: UploadStoryOptions): Promise<string> {
  const { file, title, isAnonymous, genreIds, ageRatingId, signal } = opts

  // Phase 1 — get presigned URL
  opts.onPreparing()
  const urlRes = await api.post<UploadUrlResponse>('/stories/upload-url', {
    filename: file.name,
    content_type: file.type,
    size: file.size,
  })
  const { presigned_url, upload_token } = urlRes.data

  if (signal.aborted) throw new DOMException('Dibatalkan', 'AbortError')

  // Phase 2 — PUT to R2 with progress via XMLHttpRequest (fetch has no upload progress)
  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest()

    xhr.upload.addEventListener('progress', (e) => {
      if (e.lengthComputable) {
        opts.onUploading(Math.round((e.loaded / e.total) * 100))
      }
    })

    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve()
      } else {
        reject(new Error(`Upload gagal (status ${xhr.status})`))
      }
    })

    xhr.addEventListener('error', () => reject(new Error('Upload gagal (network error)')))
    xhr.addEventListener('abort', () => reject(new DOMException('Dibatalkan', 'AbortError')))

    signal.addEventListener('abort', () => xhr.abort())

    xhr.open('PUT', presigned_url)
    xhr.setRequestHeader('Content-Type', 'application/pdf')
    xhr.send(file)
  })

  if (signal.aborted) throw new DOMException('Dibatalkan', 'AbortError')

  // Phase 3 — confirm with metadata
  opts.onSaving()
  const storyRes = await api.post<{ public_id: string }>('/stories', {
    upload_token,
    title,
    is_anonymous: isAnonymous,
    genre_ids: genreIds,
    age_rating_id: ageRatingId,
  })

  return storyRes.data.public_id
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

/** Dropzone for a single PDF file. */
function PdfDropzone({
  file,
  error,
  disabled,
  onFile,
}: {
  file: File | null
  error: string | undefined
  disabled: boolean
  onFile: (file: File) => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [isDragging, setIsDragging] = useState(false)

  function handleFiles(files: FileList | null) {
    if (files == null || files.length === 0) return
    onFile(files[0])
  }

  const borderColor = error != null
    ? 'var(--danger)'
    : isDragging
      ? 'var(--link)'
      : 'var(--ink)'

  return (
    <div>
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-label="Unggah PDF — klik atau seret berkas ke sini"
        aria-disabled={disabled}
        onClick={() => !disabled && inputRef.current?.click()}
        onKeyDown={(e) => {
          if (!disabled && (e.key === ' ' || e.key === 'Enter')) {
            e.preventDefault()
            inputRef.current?.click()
          }
        }}
        onDragOver={(e) => {
          e.preventDefault()
          if (!disabled) setIsDragging(true)
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setIsDragging(false)
          if (!disabled) handleFiles(e.dataTransfer.files)
        }}
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 'var(--space-3)',
          padding: 'var(--space-6)',
          background: isDragging ? 'var(--link-tint)' : 'var(--sunken)',
          border: `2px dashed ${borderColor}`,
          borderRadius: 'var(--radius-sm)',
          cursor: disabled ? 'not-allowed' : 'pointer',
          opacity: disabled ? 0.6 : 1,
          transition: 'background var(--dur-fast) var(--ease), border-color var(--dur-fast) var(--ease)',
          textAlign: 'center',
        }}
      >
        {file != null ? (
          <>
            <FileText size={32} color="var(--ink)" aria-hidden="true" />
            <div>
              <p style={{ fontWeight: 600, fontSize: 'var(--text-sm)', color: 'var(--ink)', margin: 0 }}>
                {file.name}
              </p>
              <p style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-3)', margin: 'var(--space-1) 0 0' }}>
                {formatBytes(file.size)}
              </p>
            </div>
            <Button variant="ghost" onClick={(e) => { e.stopPropagation(); inputRef.current?.click() }} disabled={disabled}>
              Ganti berkas
            </Button>
          </>
        ) : (
          <>
            <Upload size={32} color="var(--ink-3)" aria-hidden="true" />
            <div>
              <p style={{ fontWeight: 600, fontSize: 'var(--text-sm)', color: 'var(--ink)', margin: 0 }}>
                Klik atau seret berkas PDF ke sini
              </p>
              <p style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-3)', margin: 'var(--space-1) 0 0' }}>
                Hanya PDF · Maks. 10 MB
              </p>
            </div>
          </>
        )}
      </div>

      {error != null && (
        <p
          role="alert"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--space-1)',
            marginTop: 'var(--space-2)',
            fontSize: 'var(--text-xs)',
            color: 'var(--danger)',
          }}
        >
          {error}
        </p>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="application/pdf"
        aria-hidden="true"
        style={{ display: 'none' }}
        onChange={(e) => handleFiles(e.target.files)}
      />
    </div>
  )
}

/** Progress display during the 3-phase upload. */
function UploadProgress({ phase, uploadPct }: { phase: UploadPhase; uploadPct: number }) {
  const label =
    phase === 'preparing'
      ? 'Menyiapkan…'
      : phase === 'uploading'
        ? `Mengunggah berkas…`
        : 'Menyimpan cerita…'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)', padding: 'var(--space-5) 0' }}>
      <p style={{ fontFamily: 'var(--font-body)', fontSize: 'var(--text-base)', color: 'var(--ink)', margin: 0 }}>
        {label}
      </p>
      <ProgressBar
        value={
          phase === 'preparing'
            ? 0
            : phase === 'uploading'
              ? uploadPct
              : 100
        }
        label={phase === 'uploading' ? undefined : undefined}
      />
    </div>
  )
}

/** Success card shown after upload completes. */
function SuccessCard({
  publicId,
  onClose,
}: {
  publicId: string
  onClose: () => void
}) {
  const { toast } = useToast()
  const boxUrl = typeof window !== 'undefined'
    ? `${window.location.origin}/cerita/${publicId}`
    : `/cerita/${publicId}`

  function handleCopy() {
    void navigator.clipboard.writeText(boxUrl).then(() => {
      toast('Link disalin', 'success')
    })
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-5)',
        alignItems: 'center',
        padding: 'var(--space-5) 0',
        textAlign: 'center',
        // Landing animation: card drops from -8px
        animation: 'buku-land 200ms var(--ease) both',
      }}
    >
      <style>{`
        @keyframes buku-land {
          from { transform: translateY(-8px); opacity: 0.6; }
          to   { transform: translateY(0);    opacity: 1;   }
        }
      `}</style>

      <div style={{
        width: '64px',
        height: '64px',
        background: 'var(--primary)',
        border: 'var(--border)',
        borderRadius: 'var(--radius-sm)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: 'var(--shadow-md)',
      }}>
        <FileText size={32} color="var(--ink)" aria-hidden="true" />
      </div>

      <div>
        <p style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-2xl)', fontWeight: 700, color: 'var(--ink)', margin: 0 }}>
          Ceritamu sudah terbit!
        </p>
      </div>

      {/* Link box */}
      <div style={{
        width: '100%',
        background: 'var(--sunken)',
        border: 'var(--border)',
        borderRadius: 'var(--radius-sm)',
        padding: 'var(--space-3) var(--space-4)',
        fontFamily: 'var(--font-body)',
        fontSize: 'var(--text-sm)',
        color: 'var(--ink-2)',
        wordBreak: 'break-all',
        textAlign: 'left',
      }}>
        {boxUrl}
      </div>

      <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap', justifyContent: 'center' }}>
        <Button variant="primary" onClick={handleCopy}>
          <Copy size={16} aria-hidden="true" style={{ marginRight: 'var(--space-2)' }} />
          Salin link
        </Button>
        <Button
          variant="secondary"
          onClick={() => { onClose(); window.location.href = `/cerita/${publicId}` }}
        >
          <ExternalLink size={16} aria-hidden="true" style={{ marginRight: 'var(--space-2)' }} />
          Lihat box
        </Button>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Mobile step indicator
// ---------------------------------------------------------------------------

function StepIndicator({ step }: { step: MobileStep }) {
  const steps: { n: MobileStep; label: string }[] = [
    { n: 1, label: 'Info' },
    { n: 2, label: 'Kategori' },
    { n: 3, label: 'Berkas' },
  ]

  return (
    <div
      aria-label={`Langkah ${step} dari 3`}
      style={{
        display: 'flex',
        gap: 'var(--space-3)',
        marginBottom: 'var(--space-5)',
      }}
    >
      {steps.map(({ n, label }) => {
        const isActive = n === step
        const isDone = n < step
        return (
          <div
            key={n}
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 'var(--space-1)',
            }}
          >
            <div style={{
              height: '4px',
              width: '100%',
              background: isActive || isDone ? 'var(--primary)' : 'var(--sunken)',
              border: '1px solid var(--ink)',
              borderRadius: 'var(--radius-xs)',
            }} />
            <span style={{
              fontSize: 'var(--text-xs)',
              color: isActive ? 'var(--ink)' : 'var(--ink-3)',
              fontWeight: isActive ? 600 : 400,
            }}>
              {label}
            </span>
          </div>
        )
      })}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export default function ModalUnggah({ open, onClose, onUploaded }: ModalUnggahProps) {
  const { toast } = useToast()

  // ── Form state ────────────────────────────────────────────────────────────
  const [tampilSebagai, setTampilSebagai] = useState<TampilSebagai>('nama')
  const [judul, setJudul] = useState('')
  const [judulError, setJudulError] = useState<string | undefined>()
  const [selectedGenres, setSelectedGenres] = useState<number[]>([])
  const [selectedAgeRating, setSelectedAgeRating] = useState<string>('')
  const [pdfFile, setPdfFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState<string | undefined>()

  // ── Upload state ──────────────────────────────────────────────────────────
  const [phase, setPhase] = useState<UploadPhase>('idle')
  const [uploadPct, setUploadPct] = useState(0)
  const [successPublicId, setSuccessPublicId] = useState<string | null>(null)

  // ── Genre list ────────────────────────────────────────────────────────────
  const [genres, setGenres] = useState<Genre[]>([])

  // ── Mobile step ───────────────────────────────────────────────────────────
  const [mobileStep, setMobileStep] = useState<MobileStep>(1)
  const [isMobile, setIsMobile] = useState(false)

  // ── Abort controller for PUT ──────────────────────────────────────────────
  const abortRef = useRef<AbortController | null>(null)

  const isUploading = phase === 'preparing' || phase === 'uploading' || phase === 'saving'
  const isDone = phase === 'done'

  // ── Detect mobile viewport ────────────────────────────────────────────────
  useEffect(() => {
    if (typeof window === 'undefined') return
    const mq = window.matchMedia('(max-width: 639px)')
    setIsMobile(mq.matches)
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

  // ── Fetch genres on first open ────────────────────────────────────────────
  useEffect(() => {
    if (!open || genres.length > 0) return
    api.get<Genre[]>('/genres').then((res) => setGenres(res.data)).catch(() => {
      // non-fatal: genre chips just won't appear
    })
  }, [open, genres.length])

  // ── Reset all state when modal closes ────────────────────────────────────
  const resetState = useCallback(() => {
    abortRef.current?.abort()
    abortRef.current = null
    setTampilSebagai('nama')
    setJudul('')
    setJudulError(undefined)
    setSelectedGenres([])
    setSelectedAgeRating('')
    setPdfFile(null)
    setFileError(undefined)
    setPhase('idle')
    setUploadPct(0)
    setSuccessPublicId(null)
    setMobileStep(1)
  }, [])

  function handleClose() {
    if (isUploading) return // prevent close during upload
    resetState()
    onClose()
  }

  // ── Genre toggle ──────────────────────────────────────────────────────────
  function handleGenreToggle(genreId: number) {
    setSelectedGenres((prev) =>
      prev.includes(genreId)
        ? prev.filter((id) => id !== genreId)
        : prev.length < MAX_GENRES
          ? [...prev, genreId]
          : prev,
    )
  }

  // ── File selection ────────────────────────────────────────────────────────
  function handleFile(file: File) {
    const err = validateFile(file)
    setFileError(err)
    if (err == null) setPdfFile(file)
    else setPdfFile(null)
  }

  // ── Validation helpers per step (mobile) ─────────────────────────────────
  function validateStep1(): boolean {
    const err = validateJudul(judul)
    setJudulError(err)
    return err == null
  }

  function validateStep2(): boolean {
    return selectedGenres.length >= 1 && selectedAgeRating !== ''
  }

  // ── Desktop form validity ─────────────────────────────────────────────────
  const isFormValid =
    judul.trim().length >= 3 &&
    judul.trim().length <= 150 &&
    selectedGenres.length >= 1 &&
    selectedAgeRating !== '' &&
    pdfFile != null &&
    fileError == null

  // ── Upload handler ────────────────────────────────────────────────────────
  async function handleUpload() {
    // Validate everything first
    const judulErr = validateJudul(judul)
    setJudulError(judulErr)
    const fileErr = validateFile(pdfFile)
    setFileError(fileErr)
    if (judulErr != null || fileErr != null || selectedGenres.length < 1 || selectedAgeRating === '') return

    setPhase('preparing')
    setUploadPct(0)
    abortRef.current = new AbortController()
    const { signal } = abortRef.current

    try {
      const publicId = await uploadStory({
        file: pdfFile!,
        title: judul.trim(),
        isAnonymous: tampilSebagai === 'anonim',
        genreIds: selectedGenres,
        ageRatingId: parseInt(selectedAgeRating, 10),
        signal,
        onPreparing: () => setPhase('preparing'),
        onUploading: (pct) => { setPhase('uploading'); setUploadPct(pct) },
        onSaving: () => setPhase('saving'),
      })

      setPhase('done')
      setSuccessPublicId(publicId)
      onUploaded?.()
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return
      setPhase('idle')

      if (err instanceof AppError) {
        if (err.code === 'DAILY_LIMIT_EXCEEDED' || err.statusCode === 429) {
          toast('Batas unggahan hari ini tercapai. Coba lagi besok.', 'warning')
        } else {
          toast(err.message, 'error')
        }
      } else {
        toast('Gagal mengunggah cerita. Coba lagi.', 'error')
      }
    } finally {
      abortRef.current = null
    }
  }

  // ── Render form sections ──────────────────────────────────────────────────

  const sectionTampilSebagai = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
      <p style={{ fontFamily: 'var(--font-body)', fontSize: 'var(--text-sm)', fontWeight: 600, color: 'var(--ink)', margin: 0 }}>
        Tampil sebagai
      </p>
      <KartuPilih
        label="Tampil dengan nama"
        description="Pembaca melihat nama tampilan kamu"
        value="nama"
        checked={tampilSebagai === 'nama'}
        onChange={() => setTampilSebagai('nama')}
        name="tampil-sebagai"
      />
      <KartuPilih
        label="Anonim"
        description="Namamu tidak ditampilkan ke pembaca"
        value="anonim"
        checked={tampilSebagai === 'anonim'}
        onChange={() => setTampilSebagai('anonim')}
        name="tampil-sebagai"
      />
    </div>
  )

  const sectionJudul = (
    <div>
      <Input
        label="Judul cerita"
        value={judul}
        onChange={(e) => {
          setJudul(e.target.value)
          if (judulError != null) setJudulError(validateJudul(e.target.value))
        }}
        maxLength={150}
        placeholder="Contoh: Gadis di Balik Jendela"
        error={judulError}
        disabled={isUploading}
      />
      <p style={{ marginTop: 'var(--space-1)', fontSize: 'var(--text-xs)', color: 'var(--ink-3)' }}>
        3–150 karakter
      </p>
    </div>
  )

  const sectionGenre = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 'var(--space-2)' }}>
        <p style={{ fontFamily: 'var(--font-body)', fontSize: 'var(--text-sm)', fontWeight: 600, color: 'var(--ink)', margin: 0 }}>
          Genre
        </p>
        <span style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-3)' }}>
          {selectedGenres.length}/{MAX_GENRES} dipilih
        </span>
      </div>
      {genres.length > 0 ? (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
          {genres.map((g) => (
            <ChipGenre
              key={g.id}
              genreId={g.id}
              label={g.name}
              selected={selectedGenres.includes(g.id)}
              onToggle={handleGenreToggle}
              selectedCount={selectedGenres.length}
              maxSelections={MAX_GENRES}
            />
          ))}
        </div>
      ) : (
        <p style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-3)', margin: 0 }}>Memuat genre…</p>
      )}
      {selectedGenres.length >= MAX_GENRES && (
        <p style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-2)', margin: 0 }}>
          Maksimal 5 genre dipilih.
        </p>
      )}
    </div>
  )

  const sectionUsia = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
      <p style={{ fontFamily: 'var(--font-body)', fontSize: 'var(--text-sm)', fontWeight: 600, color: 'var(--ink)', margin: 0 }}>
        Usia pembaca
      </p>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-2)' }}>
        {AGE_RATINGS.map(({ value, label, description }) => (
          <KartuPilih
            key={value}
            label={label}
            description={description}
            value={value}
            checked={selectedAgeRating === value}
            onChange={setSelectedAgeRating}
            name="usia"
          />
        ))}
      </div>
    </div>
  )

  const sectionBerkas = (
    <PdfDropzone
      file={pdfFile}
      error={fileError}
      disabled={isUploading}
      onFile={handleFile}
    />
  )

  // ── Mobile wizard content ─────────────────────────────────────────────────
  function renderMobileStep() {
    switch (mobileStep) {
      case 1:
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
            {sectionTampilSebagai}
            {sectionJudul}
          </div>
        )
      case 2:
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
            {sectionGenre}
            {sectionUsia}
          </div>
        )
      case 3:
        return sectionBerkas
    }
  }

  // ── Mobile footer ─────────────────────────────────────────────────────────
  function renderMobileFooter() {
    if (mobileStep === 1) {
      return (
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <Button
            variant="primary"
            onClick={() => { if (validateStep1()) setMobileStep(2) }}
          >
            Selanjutnya
          </Button>
        </div>
      )
    }
    if (mobileStep === 2) {
      return (
        <div style={{ display: 'flex', gap: 'var(--space-3)', justifyContent: 'space-between' }}>
          <Button variant="ghost" onClick={() => setMobileStep(1)}>
            Kembali
          </Button>
          <Button
            variant="primary"
            onClick={() => { if (validateStep2()) setMobileStep(3) }}
            disabled={!validateStep2()}
            disabledReason="Pilih minimal 1 genre dan usia pembaca"
          >
            Selanjutnya
          </Button>
        </div>
      )
    }
    // Step 3
    return (
      <div style={{ display: 'flex', gap: 'var(--space-3)', justifyContent: 'space-between' }}>
        <Button variant="ghost" onClick={() => setMobileStep(2)} disabled={isUploading}>
          Kembali
        </Button>
        <Button
          variant="primary"
          onClick={handleUpload}
          loading={isUploading}
          disabled={pdfFile == null || isUploading}
          disabledReason="Pilih berkas PDF terlebih dahulu"
        >
          Unggah cerita
        </Button>
      </div>
    )
  }

  // ── Desktop footer ────────────────────────────────────────────────────────
  const desktopFooter = (
    <div style={{ display: 'flex', gap: 'var(--space-3)', justifyContent: 'flex-end' }}>
      <Button variant="ghost" onClick={handleClose} disabled={isUploading}>
        Batal
      </Button>
      <Button
        variant="primary"
        onClick={handleUpload}
        loading={isUploading}
        disabled={!isFormValid || isUploading}
        disabledReason="Lengkapi semua field terlebih dahulu"
      >
        Unggah cerita
      </Button>
    </div>
  )

  // ── Determine modal title ─────────────────────────────────────────────────
  const modalTitle = isDone ? 'Cerita terbit!' : 'Unggah cerita'

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={modalTitle}
      closeOnEsc={!isUploading}
      size="md"
      fullScreenMobile
      footer={
        isDone
          ? undefined
          : isUploading
            ? undefined
            : isMobile
              ? renderMobileFooter()
              : desktopFooter
      }
    >
      {/* Success screen */}
      {isDone && successPublicId != null && (
        <SuccessCard publicId={successPublicId} onClose={handleClose} />
      )}

      {/* Upload progress screen */}
      {isUploading && (
        <UploadProgress phase={phase} uploadPct={uploadPct} />
      )}

      {/* Form */}
      {!isUploading && !isDone && (
        <>
          {isMobile ? (
            <>
              <StepIndicator step={mobileStep} />
              {renderMobileStep()}
            </>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
              {sectionTampilSebagai}
              {sectionJudul}
              {sectionGenre}
              {sectionUsia}
              {sectionBerkas}
            </div>
          )}
        </>
      )}
    </Modal>
  )
}

export type { ModalUnggahProps }
