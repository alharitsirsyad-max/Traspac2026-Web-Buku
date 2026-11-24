'use client'

/**
 * Halaman Box Cerita — /cerita/[publicId]
 *
 * Requirements: 9.1–9.8
 * - 2-kolom desktop (kiri: info + PDF reader; kanan: panel sticky 400px)
 * - 1 kolom mobile
 * - Genre spine strip 14px
 * - Judul, penulis, tanggal, chip genre, badge usia, rating
 * - Tombol "Baca cerita" → PembacaPDF
 * - Baris aksi: Salin link, Bagikan, Laporkan (hanya jika bukan milik user)
 * - hidden/removed (non-penulis) → halaman "tidak tersedia"
 * - Penulis melihat banner info
 */

import { useCallback } from 'react'
import { useParams } from 'next/navigation'
import { Flag, Share2, Link as LinkIcon } from 'lucide-react'

import { useStory } from '@/hooks/useStory'
import { useMe } from '@/hooks/useMe'
import { useMyIdentity } from '@/hooks/useMyIdentity'
import { getSpineCSSVar } from '@/lib/genres'
import Avatar from '@/components/ui/Avatar'
import Badge from '@/components/ui/Badge'
import Banner from '@/components/ui/Banner'
import Button from '@/components/ui/Button'
import Skeleton from '@/components/ui/Skeleton'
import StarRating from '@/components/ui/StarRating'
import PembacaPDF from '@/components/box/PembacaPDF'
import { useToast } from '@/components/ui/ToastProvider'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(isoString: string): string {
  return new Date(isoString).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

// ─── Sub-component: Genre chip (display only, non-interactive) ────────────────

function GenreChipDisplay({ label, genreId }: { label: string; genreId: number }) {
  // getSpineCSSVar returns e.g. "var(--spine-sakura)", we need "var(--tint-sakura)"
  const spineVar = getSpineCSSVar(genreId) // var(--spine-{name})
  const tintVar = spineVar.replace('--spine-', '--tint-')
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: 'var(--space-1) var(--space-3)',
        background: tintVar,
        border: 'var(--border)',
        borderRadius: 'var(--radius-pill)',
        fontFamily: 'var(--font-body)',
        fontSize: 'var(--text-sm)',
        fontWeight: 600,
        color: 'var(--ink)',
        whiteSpace: 'nowrap',
      }}
    >
      {label}
    </span>
  )
}

// ─── Sub-component: Halaman tidak tersedia ────────────────────────────────────

function HalamanTidakTersedia() {
  return (
    <main
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '60vh',
        padding: 'var(--space-8) var(--space-4)',
        textAlign: 'center',
        gap: 'var(--space-4)',
      }}
    >
      <p
        style={{
          fontFamily: 'var(--font-display)',
          fontSize: 'var(--text-2xl)',
          fontWeight: 700,
          color: 'var(--ink)',
        }}
      >
        Cerita ini tidak tersedia.
      </p>
    </main>
  )
}

// ─── Sub-component: Loading skeleton ─────────────────────────────────────────

function BoxSkeleton() {
  return (
    <main
      style={{
        maxWidth: '1120px',
        margin: '0 auto',
        padding: 'var(--space-6) var(--space-4)',
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-5)',
      }}
    >
      <Skeleton shape="rect" height="2.5rem" width="60%" radius="var(--radius-sm)" />
      <Skeleton shape="text" width="30%" />
      <Skeleton shape="text" width="45%" />
      <Skeleton shape="rect" height="300px" />
    </main>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function HalamanBox() {
  const params = useParams<{ publicId: string }>()
  const publicId = params?.publicId ?? null

  const { story, isLoading, error, mutate } = useStory(publicId)
  const { me } = useMe()
  // identity is consumed by PanelPenilaian (Tasks 19-21)
  useMyIdentity(publicId)
  const { toast: showToast } = useToast()

  const isOwnStory = me != null && story != null && story.author_id === me.id
  const isHiddenForNonAuthor =
    story != null &&
    (story.status === 'hidden' || story.status === 'removed') &&
    !isOwnStory

  // ─── Handlers ─────────────────────────────────────────────────────────

  const handleCopyLink = useCallback(() => {
    const url = window.location.href
    navigator.clipboard.writeText(url).then(() => {
      showToast('Link disalin', 'success')
    })
  }, [showToast])

  const handleShare = useCallback(async () => {
    if (!story) return
    if (navigator.share) {
      await navigator.share({
        title: story.title,
        url: window.location.href,
      })
    }
  }, [story])

  // ─── Loading ──────────────────────────────────────────────────────────

  if (isLoading) return <BoxSkeleton />

  // ─── Fetch error ──────────────────────────────────────────────────────

  if (error && !story) {
    return (
      <main
        style={{
          maxWidth: '480px',
          margin: '0 auto',
          padding: 'var(--space-6) var(--space-4)',
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--space-4)',
        }}
      >
        <Banner
          variant="error"
          action={
            <Button variant="secondary" onClick={() => mutate()}>
              Coba lagi
            </Button>
          }
        >
          Gagal memuat cerita. Periksa koneksimu.
        </Banner>
      </main>
    )
  }

  // ─── Not found ────────────────────────────────────────────────────────

  if (!story) return <HalamanTidakTersedia />

  // ─── Hidden / removed (non-author) ───────────────────────────────────

  if (isHiddenForNonAuthor) return <HalamanTidakTersedia />

  // ─── Computed values ──────────────────────────────────────────────────

  const primaryGenre = story.genres.reduce(
    (min, g) => (g.id < min.id ? g : min),
    story.genres[0] ?? { id: 1, name: '' }
  )
  const spineColor = getSpineCSSVar(primaryGenre.id)
  const avgRating = story.stats.avg_rating
  const ratingCount = story.stats.rating_count
  const hasWebShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function'
  const isAnonymousAuthor = story.is_anonymous

  // ─── Render ───────────────────────────────────────────────────────────

  return (
    <main
      style={{
        maxWidth: '1120px',
        margin: '0 auto',
        padding: 'var(--space-6) var(--space-4)',
      }}
    >
      {/* Author banner (own story) */}
      {isOwnStory && (
        <div style={{ marginBottom: 'var(--space-5)' }}>
          <Banner variant="info">
            Ini ceritamu. Kamu tidak bisa memberi bintang, tetapi bisa membalas pesan.
          </Banner>
        </div>
      )}

      {/* Two-column layout */}
      <div className="box-layout">
        {/* ── Left column ── */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-5)',
            minWidth: 0,
          }}
        >
          {/* Story header card */}
          <div
            style={{
              display: 'flex',
              gap: 0,
              border: 'var(--border)',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--surface)',
              boxShadow: 'var(--shadow-md)',
              overflow: 'hidden',
            }}
          >
            {/* Genre spine strip — 14px */}
            <div
              aria-hidden="true"
              style={{
                width: '14px',
                flexShrink: 0,
                backgroundColor: spineColor,
              }}
            />

            {/* Story info */}
            <div
              style={{
                flex: 1,
                padding: 'var(--space-5)',
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--space-4)',
                minWidth: 0,
              }}
            >
              {/* Title */}
              <h1
                className="box-title"
                style={{
                  fontFamily: 'var(--font-display)',
                  fontWeight: 800,
                  color: 'var(--ink)',
                  lineHeight: 1.2,
                  margin: 0,
                }}
              >
                {story.title}
              </h1>

              {/* Author row */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 'var(--space-3)',
                }}
              >
                <Avatar
                  src={isAnonymousAuthor ? null : story.author.avatar_url}
                  name={isAnonymousAuthor ? 'Penulis Anonim' : story.author.display_name}
                  userId={story.author_id ?? undefined}
                  size={32}
                  isAnonymous={isAnonymousAuthor}
                />
                <span
                  style={{
                    fontFamily: 'var(--font-body)',
                    fontSize: 'var(--text-sm)',
                    color: 'var(--ink)',
                    fontWeight: 600,
                  }}
                >
                  {isAnonymousAuthor ? 'Penulis Anonim' : story.author.display_name}
                </span>
                <span
                  style={{
                    fontFamily: 'var(--font-body)',
                    fontSize: 'var(--text-sm)',
                    color: 'var(--ink-2)',
                  }}
                >
                  {formatDate(story.created_at)}
                </span>
              </div>

              {/* Genre chips */}
              {story.genres.length > 0 && (
                <div
                  style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}
                  aria-label="Genre"
                >
                  {story.genres.map((g) => (
                    <GenreChipDisplay key={g.id} label={g.name} genreId={g.id} />
                  ))}
                </div>
              )}

              {/* Age badge + rating row */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 'var(--space-4)',
                  flexWrap: 'wrap',
                }}
              >
                <Badge variant="age" value={story.age_rating.label as 'Semua Umur' | '13+' | '17+' | '21+'} />

                {avgRating != null ? (
                  <div
                    style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}
                    aria-label={`Rata-rata ${avgRating.toFixed(1)} dari 5 bintang, ${ratingCount} penilai`}
                  >
                    <StarRating value={Math.round(avgRating)} readOnly />
                    <span
                      style={{
                        fontFamily: 'var(--font-body)',
                        fontSize: 'var(--text-sm)',
                        color: 'var(--ink)',
                        fontWeight: 600,
                      }}
                    >
                      {avgRating.toFixed(1)}
                    </span>
                    <span
                      style={{
                        fontFamily: 'var(--font-body)',
                        fontSize: 'var(--text-sm)',
                        color: 'var(--ink-2)',
                      }}
                    >
                      ({ratingCount})
                    </span>
                  </div>
                ) : (
                  <span
                    style={{
                      fontFamily: 'var(--font-body)',
                      fontSize: 'var(--text-sm)',
                      color: 'var(--ink-2)',
                    }}
                  >
                    Belum ada penilaian
                  </span>
                )}
              </div>

              {/* Action bar */}
              <div
                style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap', alignItems: 'center' }}
                data-testid="action-bar"
              >
                <Button
                  variant="secondary"
                  onClick={handleCopyLink}
                  aria-label="Salin link"
                >
                  <LinkIcon size={16} aria-hidden="true" />
                  <span style={{ marginLeft: 'var(--space-1)' }}>Salin link</span>
                </Button>

                {hasWebShare && (
                  <Button
                    variant="secondary"
                    onClick={handleShare}
                    aria-label="Bagikan"
                  >
                    <Share2 size={16} aria-hidden="true" />
                    <span style={{ marginLeft: 'var(--space-1)' }}>Bagikan</span>
                  </Button>
                )}

                {!isOwnStory && (
                  <button
                    type="button"
                    aria-label="Laporkan cerita"
                    data-testid="btn-laporkan"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: '44px',
                      height: '44px',
                      border: 'var(--border)',
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--surface)',
                      color: 'var(--ink)',
                      cursor: 'pointer',
                      boxShadow: 'var(--shadow-sm)',
                      transition: 'transform var(--dur-fast) var(--ease), box-shadow var(--dur-fast) var(--ease)',
                    }}
                  >
                    <Flag size={18} strokeWidth={2} aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* PDF Reader */}
          <PembacaPDF publicId={story.public_id} />
        </div>

        {/* ── Right column (sticky panel placeholder) ── */}
        <div className="box-panel">
          {/* PanelPenilaian — Task 19-21 */}
        </div>
      </div>

      {/* Layout styles */}
      <style>{`
        .box-title {
          font-size: var(--text-2xl);
        }
        .box-layout {
          display: flex;
          flex-direction: column;
          gap: var(--space-5);
        }
        .box-panel {
          display: none;
        }
        @media (min-width: 1024px) {
          .box-title {
            font-size: var(--text-4xl);
          }
          .box-layout {
            flex-direction: row;
            align-items: flex-start;
            gap: var(--space-6);
          }
          .box-layout > :first-child {
            flex: 1;
            min-width: 0;
          }
          .box-panel {
            display: block;
            width: 400px;
            flex-shrink: 0;
            position: sticky;
            top: var(--space-6);
          }
        }
      `}</style>
    </main>
  )
}
