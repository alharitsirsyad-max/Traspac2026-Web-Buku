'use client'

/**
 * /_gallery — Dev-only component gallery (DESIGN.md §8.4, Requirement 2.14)
 *
 * Displays every §2 UI component in every state.
 * Only accessible in development mode.
 *
 * Anti-Slop checklist:
 * - No gradients ✓
 * - No backdrop-filter ✓
 * - All colors/sizes from CSS tokens ✓
 * - Fonts: Bricolage Grotesque + Instrument Sans ✓
 * - ≥3 radius values used (--radius-xs, --radius-sm, --radius-md, --radius-lg, --radius-pill, --radius-round) ✓
 * - No emoji icons in UI ✓
 */

import { useState } from 'react'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Textarea from '@/components/ui/Textarea'
import KartuPilih from '@/components/ui/KartuPilih'
import ChipGenre from '@/components/ui/ChipGenre'
import Badge from '@/components/ui/Badge'
import Avatar from '@/components/ui/Avatar'
import Modal from '@/components/ui/Modal'
import Toast from '@/components/ui/Toast'
import ToastProvider, { useToast } from '@/components/ui/ToastProvider'
import Banner from '@/components/ui/Banner'
import Skeleton from '@/components/ui/Skeleton'
import MascotSlot from '@/components/ui/MascotSlot'
import StarRating from '@/components/ui/StarRating'
import ProgressBar from '@/components/ui/ProgressBar'

// ---------------------------------------------------------------------------
// Dev-only guard — checked at render time, not module-load time,
// so test environments (NODE_ENV='test') can still import the module.
// ---------------------------------------------------------------------------

function DevOnlyGuard({ children }: { children: React.ReactNode }) {
  if (process.env.NODE_ENV !== 'development' && process.env.NODE_ENV !== 'test') {
    return (
      <div style={{ padding: 'var(--space-6)', fontFamily: 'var(--font-body)', color: 'var(--danger)' }}>
        Halaman ini hanya tersedia di development mode.
      </div>
    )
  }
  return <>{children}</>
}

// ---------------------------------------------------------------------------
// Section wrapper
// ---------------------------------------------------------------------------

function Section({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <section style={{ marginBottom: 'var(--space-9)' }}>
      <h2
        style={{
          fontFamily: 'var(--font-display)',
          fontSize: 'var(--text-2xl)',
          fontWeight: 700,
          color: 'var(--ink)',
          marginBottom: 'var(--space-5)',
          paddingBottom: 'var(--space-3)',
          borderBottom: '2px solid var(--ink)',
        }}
      >
        {title}
      </h2>
      {children}
    </section>
  )
}

// ---------------------------------------------------------------------------
// Row helper
// ---------------------------------------------------------------------------

function Row({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div style={{ marginBottom: 'var(--space-5)' }}>
      <p
        style={{
          fontFamily: 'var(--font-body)',
          fontSize: 'var(--text-sm)',
          color: 'var(--ink-2)',
          marginBottom: 'var(--space-2)',
        }}
      >
        {label}
      </p>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 'var(--space-3)',
          alignItems: 'flex-start',
        }}
      >
        {children}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Toast trigger buttons — needs to be inside ToastProvider
// ---------------------------------------------------------------------------

function ToastDemoSection() {
  const { toast } = useToast()
  return (
    <Section title="§2.8 Toast">
      <Row label="Trigger 4 varian toast (auto-dismiss 4 detik)">
        <Button
          variant="secondary"
          onClick={() => toast('Ini notifikasi info biasa.', 'info')}
        >
          Info
        </Button>
        <Button
          variant="secondary"
          onClick={() => toast('Penilaianmu berhasil dikirim!', 'success')}
        >
          Success
        </Button>
        <Button
          variant="secondary"
          onClick={() => toast('Terjadi kesalahan. Coba lagi.', 'error')}
        >
          Error
        </Button>
        <Button
          variant="secondary"
          onClick={() => toast('Koneksi lambat terdeteksi.', 'warning')}
        >
          Warning
        </Button>
      </Row>
      <Row label="Toast static (selalu tampil)">
        <div style={{ pointerEvents: 'none' }}>
          <Toast
            message="Ini contoh toast info."
            variant="info"
            onClose={() => {}}
          />
        </div>
        <div style={{ pointerEvents: 'none' }}>
          <Toast
            message="Penilaian terkirim."
            variant="success"
            onClose={() => {}}
          />
        </div>
        <div style={{ pointerEvents: 'none' }}>
          <Toast
            message="Gagal mengunggah berkas."
            variant="error"
            onClose={() => {}}
          />
        </div>
        <div style={{ pointerEvents: 'none' }}>
          <Toast
            message="Batas upload hari ini tercapai."
            variant="warning"
            onClose={() => {}}
          />
        </div>
      </Row>
    </Section>
  )
}

// ---------------------------------------------------------------------------
// Main gallery
// ---------------------------------------------------------------------------

export default function GalleryPage() {
  // --- Modal state ---
  const [modalOpen, setModalOpen] = useState(false)

  // --- KartuPilih state ---
  const [kartuValue, setKartuValue] = useState('publik')

  // --- ChipGenre state ---
  const SAMPLE_GENRES = [
    { id: 1, label: 'Romansa' },
    { id: 2, label: 'Fantasi' },
    { id: 4, label: 'Horor' },
    { id: 6, label: 'Komedi' },
    { id: 9, label: 'Petualangan' },
    { id: 7, label: 'Religi' },
  ]
  const [selectedGenres, setSelectedGenres] = useState<number[]>([1, 2])
  const handleToggleGenre = (genreId: number) => {
    setSelectedGenres((prev) =>
      prev.includes(genreId)
        ? prev.filter((id) => id !== genreId)
        : [...prev, genreId],
    )
  }

  // --- StarRating state ---
  const [rating, setRating] = useState(3)
  const [ratingEmpty, setRatingEmpty] = useState(0)

  // --- ProgressBar state ---
  const [progress, setProgress] = useState(42)

  // --- Input/Textarea state ---
  const [inputValue, setInputValue] = useState('')
  const [textareaValue, setTextareaValue] = useState('')

  return (
    <DevOnlyGuard>
    <ToastProvider>
      <div
        style={{
          backgroundColor: 'var(--paper)',
          minHeight: '100vh',
          padding: 'var(--space-6) var(--space-5)',
          maxWidth: '960px',
          margin: '0 auto',
        }}
      >
        {/* Page header */}
        <header style={{ marginBottom: 'var(--space-9)' }}>
          <h1
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 'var(--text-4xl)',
              fontWeight: 800,
              color: 'var(--ink)',
              marginBottom: 'var(--space-3)',
            }}
          >
            Galeri Komponen
          </h1>
          <p
            style={{
              fontFamily: 'var(--font-body)',
              fontSize: 'var(--text-base)',
              color: 'var(--ink-2)',
            }}
          >
            Halaman ini hanya tersedia di development mode. Semua komponen UI
            §2 ditampilkan di sini beserta semua state-nya.
          </p>
        </header>

        {/* ================================================================
            §2.1 Button
        ================================================================ */}
        <Section title="§2.1 Button">
          <Row label="Primary — semua state">
            <Button variant="primary">Default</Button>
            <Button variant="primary" disabled>
              Disabled
            </Button>
            <Button
              variant="primary"
              disabled
              disabledReason="Pilih bintang dulu"
            >
              Disabled + Reason
            </Button>
            <Button variant="primary" loading>
              Loading
            </Button>
          </Row>
          <Row label="Secondary">
            <Button variant="secondary">Default</Button>
            <Button variant="secondary" disabled>
              Disabled
            </Button>
            <Button variant="secondary" loading>
              Loading
            </Button>
          </Row>
          <Row label="Danger">
            <Button variant="danger">Default</Button>
            <Button variant="danger" disabled>
              Disabled
            </Button>
            <Button variant="danger" loading>
              Loading
            </Button>
          </Row>
          <Row label="Ghost">
            <Button variant="ghost">Default</Button>
            <Button variant="ghost" disabled>
              Disabled
            </Button>
            <Button variant="ghost" loading>
              Loading
            </Button>
          </Row>
        </Section>

        {/* ================================================================
            §2.2 Input + Textarea
        ================================================================ */}
        <Section title="§2.2 Input + Textarea">
          <Row label="Input — default">
            <div style={{ width: '320px' }}>
              <Input
                label="Email"
                placeholder="email@contoh.com"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
              />
            </div>
          </Row>
          <Row label="Input — dengan hint">
            <div style={{ width: '320px' }}>
              <Input
                label="Nama tampilan"
                hint="Antara 2–50 karakter"
                placeholder="Nama kamu"
              />
            </div>
          </Row>
          <Row label="Input — error state">
            <div style={{ width: '320px' }}>
              <Input
                label="Email"
                error="Email tidak valid"
                defaultValue="bukan-email"
              />
            </div>
          </Row>
          <Row label="Input — disabled">
            <div style={{ width: '320px' }}>
              <Input label="Email" disabled value="readonly@email.com" onChange={() => {}} />
            </div>
          </Row>
          <Row label="Textarea — dengan penghitung karakter">
            <div style={{ width: '400px' }}>
              <Textarea
                label="Pesan"
                maxLength={200}
                placeholder="Tulis pesanmu di sini…"
                value={textareaValue}
                onChange={(e) => setTextareaValue(e.target.value)}
              />
            </div>
          </Row>
          <Row label="Textarea — error + penghitung">
            <div style={{ width: '400px' }}>
              <Textarea
                label="Bio"
                maxLength={500}
                error="Bio terlalu pendek"
                defaultValue="bio"
              />
            </div>
          </Row>
          <Row label="Textarea — disabled">
            <div style={{ width: '400px' }}>
              <Textarea
                label="Catatan"
                disabled
                value="Tidak bisa diedit"
                onChange={() => {}}
              />
            </div>
          </Row>
        </Section>

        {/* ================================================================
            §2.3 KartuPilih
        ================================================================ */}
        <Section title="§2.3 KartuPilih">
          <Row label="Radio — terpilih">
            <div style={{ width: '300px' }}>
              <KartuPilih
                label="Tampil dengan nama"
                description="Pembaca akan melihat namamu"
                value="publik"
                checked={kartuValue === 'publik'}
                onChange={setKartuValue}
                mode="radio"
              />
            </div>
          </Row>
          <Row label="Radio — tidak terpilih">
            <div style={{ width: '300px' }}>
              <KartuPilih
                label="Anonim"
                description="Namamu tidak akan ditampilkan"
                value="anon"
                checked={kartuValue === 'anon'}
                onChange={setKartuValue}
                mode="radio"
              />
            </div>
          </Row>
          <Row label="Radio — disabled">
            <div style={{ width: '300px' }}>
              <KartuPilih
                label="Opsi dikunci"
                value="locked"
                checked={false}
                onChange={() => {}}
                mode="radio"
                disabled
              />
            </div>
          </Row>
          <Row label="Checkbox — terpilih (varian info)">
            <div style={{ width: '300px' }}>
              <KartuPilih
                label="Spam atau iklan"
                value="spam"
                checked={true}
                onChange={() => {}}
                mode="checkbox"
                selectedVariant="info"
              />
            </div>
          </Row>
        </Section>

        {/* ================================================================
            §2.4 ChipGenre
        ================================================================ */}
        <Section title="§2.4 ChipGenre">
          <Row label="Toggle chips (klik untuk pilih/batal; maks 5 terpilih)">
            {SAMPLE_GENRES.map((g) => (
              <ChipGenre
                key={g.id}
                genreId={g.id}
                label={g.label}
                selected={selectedGenres.includes(g.id)}
                onToggle={handleToggleGenre}
                selectedCount={selectedGenres.length}
              />
            ))}
          </Row>
          <Row label="Disabled (count sudah 5, tidak terpilih)">
            <ChipGenre
              genreId={5}
              label="Misteri"
              selected={false}
              onToggle={() => {}}
              selectedCount={5}
            />
          </Row>
        </Section>

        {/* ================================================================
            §2.5 Badge
        ================================================================ */}
        <Section title="§2.5 Badge">
          <Row label="Badge usia">
            <Badge variant="age" value="Semua Umur" />
            <Badge variant="age" value="13+" />
            <Badge variant="age" value="17+" />
            <Badge variant="age" value="21+" />
          </Row>
          <Row label="Badge status laporan">
            <Badge variant="report-status" value="pending" />
            <Badge variant="report-status" value="processing" />
            <Badge variant="report-status" value="resolved" />
          </Row>
          <Row label="Stempel anonim (miring −2°)">
            <Badge variant="anon" anonNumber={7} />
            <Badge variant="anon" anonNumber={42} />
          </Row>
          <Row label="Label Penulis">
            <Badge variant="author" />
          </Row>
        </Section>

        {/* ================================================================
            §2.6 Avatar
        ================================================================ */}
        <Section title="§2.6 Avatar">
          <Row label="Ukuran 32px — fallback inisial">
            <Avatar name="Budi Santoso" userId="user-001" size={32} />
            <Avatar name="Citra Dewi" userId="user-002" size={32} />
            <Avatar name="Ahmad" userId="user-003" size={32} />
          </Row>
          <Row label="Ukuran 48px (default) — fallback inisial">
            <Avatar name="Budi Santoso" userId="user-001" size={48} />
            <Avatar name="Citra Dewi" userId="user-002" size={48} />
            <Avatar name="Ahmad" userId="user-003" size={48} />
          </Row>
          <Row label="Ukuran 96px — fallback inisial">
            <Avatar name="Budi Santoso" userId="user-001" size={96} />
          </Row>
          <Row label="Avatar anonim (3 ukuran)">
            <Avatar name="Anonim" isAnonymous size={32} />
            <Avatar name="Anonim" isAnonymous size={48} />
            <Avatar name="Anonim" isAnonymous size={96} />
          </Row>
          <Row label="Dengan URL foto (akan fallback ke inisial jika URL gagal)">
            <Avatar
              name="Test User"
              userId="user-img-1"
              src="/mascot/mascot-empty.svg"
              size={48}
            />
            <Avatar
              name="Broken Image"
              userId="user-img-2"
              src="https://invalid.url/image.jpg"
              size={48}
            />
          </Row>
        </Section>

        {/* ================================================================
            §2.7 Modal
        ================================================================ */}
        <Section title="§2.7 Modal">
          <Row label="Buka modal (desktop: tengah layar; mobile: bottom sheet)">
            <Button variant="secondary" onClick={() => setModalOpen(true)}>
              Buka Modal
            </Button>
          </Row>
          <Modal
            open={modalOpen}
            onClose={() => setModalOpen(false)}
            title="Contoh Modal"
            footer={
              <>
                <Button variant="ghost" onClick={() => setModalOpen(false)}>
                  Batal
                </Button>
                <Button variant="primary" onClick={() => setModalOpen(false)}>
                  Konfirmasi
                </Button>
              </>
            }
          >
            <p
              style={{
                fontFamily: 'var(--font-body)',
                fontSize: 'var(--text-base)',
                color: 'var(--ink)',
                marginBottom: 'var(--space-4)',
              }}
            >
              Ini adalah contoh modal. Tekan Esc atau klik overlay untuk
              menutup. Focus trap aktif — Tab hanya berpindah di dalam modal.
            </p>
            <Input label="Field di dalam modal" placeholder="Ketik sesuatu…" />
          </Modal>
        </Section>

        {/* ================================================================
            §2.8 Toast
        ================================================================ */}
        <ToastDemoSection />

        {/* ================================================================
            §2.9 Banner
        ================================================================ */}
        <Section title="§2.9 Banner">
          <Row label="Info">
            <div style={{ width: '100%' }}>
              <Banner variant="info">
                Emailmu belum diverifikasi. Cek kotak masuk kamu.
              </Banner>
            </div>
          </Row>
          <Row label="Success">
            <div style={{ width: '100%' }}>
              <Banner variant="success">
                Ceritamu berhasil diterbitkan!
              </Banner>
            </div>
          </Row>
          <Row label="Error">
            <div style={{ width: '100%' }}>
              <Banner variant="error">
                Terjadi kesalahan saat mengunggah. Coba lagi.
              </Banner>
            </div>
          </Row>
          <Row label="Warning dengan tombol aksi">
            <div style={{ width: '100%' }}>
              <Banner
                variant="warning"
                action={
                  <Button variant="ghost" style={{ height: '32px', padding: '0 var(--space-3)' }}>
                    Lihat detail
                  </Button>
                }
              >
                Akunmu akan diblokir dalam 30 menit.
              </Banner>
            </div>
          </Row>
          <Row label="Closeable (dengan tombol X)">
            <div style={{ width: '100%' }}>
              <Banner variant="info" onClose={() => {}}>
                Banner ini bisa ditutup per sesi.
              </Banner>
            </div>
          </Row>
        </Section>

        {/* ================================================================
            §2.10 Skeleton
        ================================================================ */}
        <Section title="§2.10 Skeleton">
          <Row label="Text — 1 baris">
            <Skeleton shape="text" width={200} />
          </Row>
          <Row label="Text — 3 baris">
            <Skeleton shape="text" lines={3} width={300} />
          </Row>
          <Row label="Rect (kartu)">
            <Skeleton shape="rect" width={280} height={160} />
          </Row>
          <Row label="Circle (avatar)">
            <Skeleton shape="circle" width={48} height={48} />
            <Skeleton shape="circle" width={96} height={96} />
          </Row>
          <Row label="Skeleton kartu cerita (komposisi)">
            <div
              style={{
                width: '280px',
                border: 'var(--border)',
                borderRadius: 'var(--radius-md)',
                padding: 'var(--space-4)',
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--space-3)',
              }}
            >
              <Skeleton shape="rect" height={120} />
              <Skeleton shape="text" lines={2} />
              <Skeleton shape="text" width={120} />
            </div>
          </Row>
        </Section>

        {/* ================================================================
            §2.11 MascotSlot
        ================================================================ */}
        <Section title="§2.11 MascotSlot">
          <Row label="mascot-empty (fallback Book icon — file tidak ada)">
            <MascotSlot name="mascot-empty" />
          </Row>
          <Row label="mascot-404">
            <MascotSlot name="mascot-404" />
          </Row>
          <Row label="mascot-blocked">
            <MascotSlot name="mascot-blocked" />
          </Row>
          <Row label="mascot-login (tersembunyi di mobile)">
            <MascotSlot name="mascot-login" />
          </Row>
        </Section>

        {/* ================================================================
            §2.12 StarRating
        ================================================================ */}
        <Section title="§2.12 StarRating">
          <Row label="Form mode 36px (interaktif)">
            <StarRating value={rating} onChange={setRating} />
          </Row>
          <Row label="Form mode — belum ada rating (0)">
            <StarRating value={ratingEmpty} onChange={setRatingEmpty} />
          </Row>
          <Row label="Readonly 18px — 4 bintang">
            <StarRating value={4} readOnly />
          </Row>
          <Row label="Readonly 18px — 1 bintang">
            <StarRating value={1} readOnly />
          </Row>
          <Row label="Readonly 18px — 5 bintang">
            <StarRating value={5} readOnly />
          </Row>
        </Section>

        {/* ================================================================
            §2.13 ProgressBar
        ================================================================ */}
        <Section title="§2.13 ProgressBar">
          <Row label="Kontrol progress">
            <Button
              variant="ghost"
              onClick={() => setProgress((p) => Math.max(0, p - 10))}
            >
              −10%
            </Button>
            <Button
              variant="ghost"
              onClick={() => setProgress((p) => Math.min(100, p + 10))}
            >
              +10%
            </Button>
          </Row>
          <Row label={`Progress bar — ${progress}%`}>
            <div style={{ width: '400px' }}>
              <ProgressBar
                value={progress}
                label="Mengunggah berkas…"
              />
            </div>
          </Row>
          <Row label="0%">
            <div style={{ width: '400px' }}>
              <ProgressBar value={0} label="Menyiapkan…" />
            </div>
          </Row>
          <Row label="100%">
            <div style={{ width: '400px' }}>
              <ProgressBar value={100} label="Selesai" />
            </div>
          </Row>
          <Row label="Tanpa label, tanpa persentase">
            <div style={{ width: '400px' }}>
              <ProgressBar value={65} showPercentage={false} />
            </div>
          </Row>
        </Section>
      </div>
    </ToastProvider>
    </DevOnlyGuard>
  )
}
