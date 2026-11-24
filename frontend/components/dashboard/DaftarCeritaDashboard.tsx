'use client'

/**
 * DaftarCeritaDashboard — story list section in the author dashboard
 *
 * Requirements: 13.7, 13.8, 13.9
 * - "Unggah cerita" button at top → calls onUpload prop
 * - List of KartuCeritaKompak cards
 * - Skeletons while loading
 * - Empty state: text + MascotSlot + "Unggah cerita" button
 */

import { useState } from 'react'
import Button from '@/components/ui/Button'
import MascotSlot from '@/components/ui/MascotSlot'
import KartuCeritaKompak, { KartuCeritaKompakSkeleton } from './KartuCeritaKompak'
import type { StoryDashboard } from '@/types/api'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface DaftarCeritaDashboardProps {
  stories: StoryDashboard[]
  isLoading: boolean
  /** Called when the user wants to open the upload modal */
  onUpload: () => void
}

const SKELETON_COUNT = 3

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

function DaftarCeritaDashboard({
  stories,
  isLoading,
  onUpload,
}: DaftarCeritaDashboardProps): React.ReactElement {
  // Local state: optimistic removal after delete
  const [removedIds, setRemovedIds] = useState<Set<string>>(new Set())

  const visibleStories = stories.filter((s) => !removedIds.has(s.id))

  function handleDeleted(id: string): void {
    setRemovedIds((prev) => new Set(prev).add(id))
  }

  // --- Loading state -------------------------------------------------------

  if (isLoading) {
    return (
      <section aria-label="Cerita saya" aria-busy="true">
        <div style={{ marginBottom: 'var(--space-4)' }}>
          <Button variant="primary" disabled aria-label="Unggah cerita">
            Unggah cerita
          </Button>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
          {Array.from({ length: SKELETON_COUNT }).map((_, i) => (
            <KartuCeritaKompakSkeleton key={i} />
          ))}
        </div>
      </section>
    )
  }

  // --- Empty state ---------------------------------------------------------

  if (visibleStories.length === 0) {
    return (
      <section aria-label="Cerita saya">
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 'var(--space-4)',
            padding: 'var(--space-8) var(--space-4)',
            textAlign: 'center',
          }}
        >
          <MascotSlot name="mascot-empty" size="md" />
          <p
            style={{
              fontFamily: 'var(--font-body)',
              fontSize: 'var(--text-base)',
              color: 'var(--ink-2)',
              margin: 0,
            }}
          >
            Kamu belum mengunggah cerita.
          </p>
          <Button variant="primary" onClick={onUpload}>
            Unggah cerita
          </Button>
        </div>
      </section>
    )
  }

  // --- Normal list ---------------------------------------------------------

  return (
    <section aria-label="Cerita saya">
      <div style={{ marginBottom: 'var(--space-4)' }}>
        <Button variant="primary" onClick={onUpload}>
          Unggah cerita
        </Button>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
        {visibleStories.map((story) => (
          <KartuCeritaKompak
            key={story.id}
            story={story}
            onDeleted={handleDeleted}
          />
        ))}
      </div>
    </section>
  )
}

export default DaftarCeritaDashboard
export type { DaftarCeritaDashboardProps }
