'use client'

/**
 * DaftarLaporanDashboard — report list section in the author dashboard
 *
 * Requirements: 13.10
 * - List of reports made by the current user
 * - Columns: target (Cerita/Pesan), date, status chip
 * - Skeleton while loading
 * - Empty state: "Kamu belum membuat laporan."
 */

import Badge from '@/components/ui/Badge'
import Skeleton from '@/components/ui/Skeleton'
import type { Report, ReportTargetType } from '@/types/api'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface DaftarLaporanDashboardProps {
  reports: Report[]
  isLoading: boolean
}

const SKELETON_COUNT = 3

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const TARGET_LABEL: Record<ReportTargetType, string> = {
  story: 'Cerita',
  message: 'Pesan',
}

function formatDate(isoString: string): string {
  return new Date(isoString).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

function DaftarLaporanDashboard({
  reports,
  isLoading,
}: DaftarLaporanDashboardProps): React.ReactElement {
  // --- Loading state -------------------------------------------------------

  if (isLoading) {
    return (
      <section aria-label="Laporan saya" aria-busy="true">
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-3)',
          }}
        >
          {Array.from({ length: SKELETON_COUNT }).map((_, i) => (
            <Skeleton key={i} shape="rect" height={48} />
          ))}
        </div>
      </section>
    )
  }

  // --- Empty state ---------------------------------------------------------

  if (reports.length === 0) {
    return (
      <section aria-label="Laporan saya">
        <p
          style={{
            fontFamily: 'var(--font-body)',
            fontSize: 'var(--text-base)',
            color: 'var(--ink-2)',
            margin: 0,
            padding: 'var(--space-4) 0',
          }}
        >
          Kamu belum membuat laporan.
        </p>
      </section>
    )
  }

  // --- Normal list ---------------------------------------------------------

  return (
    <section aria-label="Laporan saya">
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--space-2)',
        }}
      >
        {reports.map((report) => (
          <div
            key={report.id}
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr auto',
              alignItems: 'center',
              gap: 'var(--space-3)',
              padding: 'var(--space-3) var(--space-4)',
              border: '2px solid var(--ink)',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--surface)',
            }}
          >
            <span
              style={{
                fontFamily: 'var(--font-body)',
                fontSize: 'var(--text-base)',
                color: 'var(--ink)',
              }}
            >
              {TARGET_LABEL[report.target_type]}
            </span>
            <span
              style={{
                fontFamily: 'var(--font-body)',
                fontSize: 'var(--text-sm)',
                color: 'var(--ink-2)',
              }}
            >
              {formatDate(report.created_at)}
            </span>
            <Badge variant="report-status" value={report.status} />
          </div>
        ))}
      </div>
    </section>
  )
}

export default DaftarLaporanDashboard
export type { DaftarLaporanDashboardProps }
