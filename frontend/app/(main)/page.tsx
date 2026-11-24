'use client'

/**
 * Beranda — homepage feed
 *
 * Requirements: 8.1–8.5
 * - Header "Cerita terbaru" + filter (cari, genre chips, usia, urut)
 * - Grid 1/2/3 col responsive
 * - "Muat lebih banyak" cursor pagination (not infinite scroll)
 * - Empty state + mascot-empty
 * - Loading skeletons
 * - API: GET /genres, GET /age-ratings, GET /stories via useStories
 */

import { useState, useCallback } from 'react'
import useSWR from 'swr'
import { Search } from 'lucide-react'

import { useStories } from '@/hooks/useStories'
import { api } from '@/lib/api'
import KartuCerita from '@/components/cerita/KartuCerita'
import ChipGenre from '@/components/ui/ChipGenre'
import Button from '@/components/ui/Button'
import Banner from '@/components/ui/Banner'
import MascotSlot from '@/components/ui/MascotSlot'
import type { Genre, AgeRating } from '@/types/api'

// ─── Data fetchers (stable outside component) ─────────────────────────────

async function fetchGenres(): Promise<Genre[]> {
  const res = await api.get<Genre[]>('/genres')
  return res.data
}

async function fetchAgeRatings(): Promise<AgeRating[]> {
  const res = await api.get<AgeRating[]>('/age-ratings')
  return res.data
}

// ─── Default filter values ────────────────────────────────────────────────

const DEFAULT_FILTERS = {
  q: '',
  genres: [] as number[],
  ageId: undefined as number | undefined,
  sort: 'newest' as 'newest' | 'top_rated',
}

// ─── Beranda Page ─────────────────────────────────────────────────────────

export default function BerandaPage() {
  // Filter state
  const [q, setQ] = useState(DEFAULT_FILTERS.q)
  const [selectedGenres, setSelectedGenres] = useState<number[]>(DEFAULT_FILTERS.genres)
  const [selectedAgeId, setSelectedAgeId] = useState<number | undefined>(DEFAULT_FILTERS.ageId)
  const [sort, setSort] = useState<'newest' | 'top_rated'>(DEFAULT_FILTERS.sort)

  // Static data (genres & age ratings) — cached, no revalidation needed
  const { data: genres = [] } = useSWR<Genre[]>('/genres', fetchGenres, {
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
  })
  const { data: ageRatings = [] } = useSWR<AgeRating[]>('/age-ratings', fetchAgeRatings, {
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
  })

  // Stories feed — depends on current filters
  const { stories, isLoading, isLoadingMore, error, loadMore, hasMore, retry } = useStories({
    q: q || undefined,
    // genre filter: only pass the first selected genre (API accepts single value per requirement)
    genre: selectedGenres[0],
    age: selectedAgeId,
    sort,
  })

  // ─── Handlers ───────────────────────────────────────────────────────────

  const handleGenreToggle = useCallback((genreId: number) => {
    setSelectedGenres((prev) =>
      prev.includes(genreId) ? prev.filter((id) => id !== genreId) : [...prev, genreId]
    )
  }, [])

  const handleResetFilters = useCallback(() => {
    setQ(DEFAULT_FILTERS.q)
    setSelectedGenres(DEFAULT_FILTERS.genres)
    setSelectedAgeId(DEFAULT_FILTERS.ageId)
    setSort(DEFAULT_FILTERS.sort)
  }, [])

  const hasActiveFilters =
    q !== '' ||
    selectedGenres.length > 0 ||
    selectedAgeId !== undefined ||
    sort !== 'newest'

  // ─── Render ─────────────────────────────────────────────────────────────

  return (
    <main
      style={{
        maxWidth: '1120px',
        margin: '0 auto',
        padding: 'var(--space-6) var(--space-4)',
      }}
    >
      {/* Page header */}
      <h1
        style={{
          fontFamily: 'var(--font-display)',
          fontSize: 'var(--text-3xl)',
          fontWeight: 800,
          color: 'var(--ink)',
          marginBottom: 'var(--space-6)',
        }}
      >
        Cerita terbaru
      </h1>

      {/* Filter bar */}
      <div
        aria-label="Filter cerita"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--space-4)',
          marginBottom: 'var(--space-8)',
        }}
      >
        {/* Search */}
        <div style={{ position: 'relative', maxWidth: '480px' }}>
          <Search
            size={16}
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: 'var(--space-3)',
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--ink-2)',
              pointerEvents: 'none',
            }}
          />
          <input
            type="search"
            placeholder="Cari cerita..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Cari cerita"
            className="input-base focus-ring"
            style={{ paddingLeft: 'var(--space-9)', width: '100%' }}
          />
        </div>

        {/* Genre chips */}
        {genres.length > 0 && (
          <div
            role="group"
            aria-label="Filter genre"
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 'var(--space-2)',
            }}
          >
            {genres.map((genre) => (
              <ChipGenre
                key={genre.id}
                genreId={genre.id}
                label={genre.name}
                selected={selectedGenres.includes(genre.id)}
                onToggle={handleGenreToggle}
                selectedCount={selectedGenres.length}
              />
            ))}
          </div>
        )}

        {/* Age + Sort row */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 'var(--space-3)',
            alignItems: 'center',
          }}
        >
          {/* Age filter */}
          {ageRatings.length > 0 && (
            <div
              role="group"
              aria-label="Filter usia"
              style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}
            >
              <button
                type="button"
                onClick={() => setSelectedAgeId(undefined)}
                aria-pressed={selectedAgeId === undefined}
                className={selectedAgeId === undefined ? 'btn-primary' : 'btn-secondary'}
                style={{ height: '36px', padding: '0 var(--space-3)', fontSize: 'var(--text-sm)' }}
              >
                Semua usia
              </button>
              {ageRatings.map((ar) => (
                <button
                  key={ar.id}
                  type="button"
                  onClick={() => setSelectedAgeId(ar.id === selectedAgeId ? undefined : ar.id)}
                  aria-pressed={selectedAgeId === ar.id}
                  className={selectedAgeId === ar.id ? 'btn-primary' : 'btn-secondary'}
                  style={{ height: '36px', padding: '0 var(--space-3)', fontSize: 'var(--text-sm)' }}
                >
                  {ar.label}
                </button>
              ))}
            </div>
          )}

          {/* Sort toggle */}
          <div
            role="group"
            aria-label="Urutan"
            style={{ display: 'flex', gap: 'var(--space-2)' }}
          >
            <button
              type="button"
              onClick={() => setSort('newest')}
              aria-pressed={sort === 'newest'}
              className={sort === 'newest' ? 'btn-primary' : 'btn-secondary'}
              style={{ height: '36px', padding: '0 var(--space-3)', fontSize: 'var(--text-sm)' }}
            >
              Terbaru
            </button>
            <button
              type="button"
              onClick={() => setSort('top_rated')}
              aria-pressed={sort === 'top_rated'}
              className={sort === 'top_rated' ? 'btn-primary' : 'btn-secondary'}
              style={{ height: '36px', padding: '0 var(--space-3)', fontSize: 'var(--text-sm)' }}
            >
              Rating tertinggi
            </button>
          </div>
        </div>
      </div>

      {/* Error banner */}
      {error && !isLoading && (
        <div style={{ marginBottom: 'var(--space-6)' }}>
          <Banner
            variant="error"
            action={
              <Button variant="secondary" onClick={() => retry()}>
                Coba lagi
              </Button>
            }
          >
            Gagal memuat cerita. Periksa koneksimu.
          </Banner>
        </div>
      )}

      {/* Story grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(1, 1fr)',
          gap: 'var(--space-5)',
        }}
        className="story-grid"
      >
        {/* Loading skeletons */}
        {isLoading &&
          Array.from({ length: 6 }, (_, i) => (
            <KartuCerita key={`skeleton-${i}`} loading={true} />
          ))}

        {/* Story cards */}
        {!isLoading &&
          stories.map((story) => <KartuCerita key={story.id} story={story} />)}
      </div>

      {/* Empty state */}
      {!isLoading && !error && stories.length === 0 && (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 'var(--space-5)',
            padding: 'var(--space-12) var(--space-4)',
            textAlign: 'center',
          }}
        >
          <MascotSlot name="mascot-empty" />
          <p
            style={{
              fontFamily: 'var(--font-body)',
              fontSize: 'var(--text-base)',
              color: 'var(--ink-2)',
            }}
          >
            Belum ada cerita yang cocok. Coba ubah filter.
          </p>
          {hasActiveFilters && (
            <Button variant="secondary" onClick={handleResetFilters}>
              Reset filter
            </Button>
          )}
        </div>
      )}

      {/* Load more */}
      {!isLoading && hasMore && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            marginTop: 'var(--space-8)',
          }}
        >
          <Button
            variant="secondary"
            onClick={loadMore}
            loading={isLoadingMore}
            disabled={isLoadingMore}
          >
            Muat lebih banyak
          </Button>
        </div>
      )}

      {/* Responsive grid styles */}
      <style>{`
        @media (min-width: 640px) {
          .story-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }
        @media (min-width: 1024px) {
          .story-grid {
            grid-template-columns: repeat(3, 1fr);
          }
        }
      `}</style>
    </main>
  )
}
