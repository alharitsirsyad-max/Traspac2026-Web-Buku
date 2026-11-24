'use client'

/**
 * app/admin/laporan/page.tsx — Halaman Laporan Admin (/admin/laporan)
 *
 * Requirements: 16.11–16.12
 * - GET /admin/reports dengan filter status + target_type
 * - Desktop: TabelLaporan
 * - Mobile: TabelLaporan (renders card list automatically)
 */

import { useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import TabelLaporan from '@/components/admin/TabelLaporan'
import Button from '@/components/ui/Button'
import Banner from '@/components/ui/Banner'
import { useAdminReports } from '@/hooks/useAdminReports'
import type { ReportStatus, ReportTargetType } from '@/types/api'

// ─── Filter bar ───────────────────────────────────────────────────────────────

interface FilterBarProps {
  status: ReportStatus | ''
  targetType: ReportTargetType | ''
  onStatusChange: (v: ReportStatus | '') => void
  onTargetTypeChange: (v: ReportTargetType | '') => void
  onReset: () => void
}

function FilterBar({
  status,
  targetType,
  onStatusChange,
  onTargetTypeChange,
  onReset,
}: FilterBarProps) {
  const hasFilter = status !== '' || targetType !== ''

  const selectStyle: React.CSSProperties = {
    height: 40,
    border: '2px solid var(--ink)',
    borderRadius: 'var(--radius-sm)',
    backgroundColor: 'var(--surface)',
    padding: '0 var(--space-3)',
    fontFamily: 'var(--font-body)',
    fontSize: 'var(--text-sm)',
    color: 'var(--ink)',
    outline: 'none',
    cursor: 'pointer',
  }

  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: 'var(--space-3)',
        alignItems: 'center',
        marginBottom: 'var(--space-4)',
      }}
    >
      {/* Status filter */}
      <select
        aria-label="Filter status laporan"
        value={status}
        onChange={(e) => onStatusChange(e.target.value as ReportStatus | '')}
        style={selectStyle}
      >
        <option value="">Semua status</option>
        <option value="waiting">Menunggu</option>
        <option value="processing">Diproses</option>
        <option value="done">Selesai</option>
      </select>

      {/* Target type filter */}
      <select
        aria-label="Filter jenis target"
        value={targetType}
        onChange={(e) => onTargetTypeChange(e.target.value as ReportTargetType | '')}
        style={selectStyle}
      >
        <option value="">Semua jenis</option>
        <option value="story">Cerita</option>
        <option value="message">Pesan</option>
      </select>

      {hasFilter && (
        <Button variant="ghost" onClick={onReset}>
          Reset filter
        </Button>
      )}
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AdminLaporanPage() {
  const router = useRouter()

  const [status, setStatus] = useState<ReportStatus | ''>('')
  const [targetType, setTargetType] = useState<ReportTargetType | ''>('')

  const { reports, isLoading, isLoadingMore, error, loadMore, hasMore, mutate } = useAdminReports({
    status: status || undefined,
    target_type: targetType || undefined,
    limit: 20,
  })

  const handleReportClick = useCallback(
    (reportId: string) => {
      router.push(`/admin/laporan/${reportId}`)
    },
    [router]
  )

  const handleReset = useCallback(() => {
    setStatus('')
    setTargetType('')
  }, [])

  return (
    <section aria-labelledby="admin-laporan-heading">
      <h1
        id="admin-laporan-heading"
        style={{
          fontFamily: 'var(--font-heading)',
          fontSize: 'var(--text-2xl)',
          fontWeight: 700,
          color: 'var(--ink)',
          margin: '0 0 var(--space-5) 0',
        }}
      >
        Laporan
      </h1>

      <FilterBar
        status={status}
        targetType={targetType}
        onStatusChange={setStatus}
        onTargetTypeChange={setTargetType}
        onReset={handleReset}
      />

      {/* Error state */}
      {error && !isLoading && reports.length === 0 && (
        <div style={{ maxWidth: 480, marginBottom: 'var(--space-4)' }}>
          <Banner
            variant="error"
            action={
              <Button variant="secondary" onClick={() => mutate()}>
                Coba lagi
              </Button>
            }
          >
            Gagal memuat daftar laporan. Periksa koneksimu dan coba lagi.
          </Banner>
        </div>
      )}

      {/* Empty state */}
      {!isLoading && !error && reports.length === 0 && (
        <p
          style={{
            fontFamily: 'var(--font-body)',
            fontSize: 'var(--text-base)',
            color: 'var(--ink-2)',
            margin: 0,
          }}
        >
          Tidak ada laporan yang cocok dengan filter ini.
        </p>
      )}

      {/* Table / card list */}
      {(isLoading || reports.length > 0) && (
        <TabelLaporan
          reports={reports}
          isLoading={isLoading}
          onReportClick={handleReportClick}
        />
      )}

      {/* Load more */}
      {hasMore && !isLoading && (
        <div style={{ marginTop: 'var(--space-5)', textAlign: 'center' }}>
          <Button
            variant="secondary"
            onClick={loadMore}
            disabled={isLoadingMore}
            loading={isLoadingMore}
          >
            {isLoadingMore ? 'Memuat…' : 'Muat lebih banyak'}
          </Button>
        </div>
      )}
    </section>
  )
}
