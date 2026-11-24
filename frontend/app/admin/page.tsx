'use client'

/**
 * app/admin/page.tsx — Halaman Ringkasan Admin (/admin)
 *
 * Requirements: 16.2
 * - Menampilkan 3 angka jujur dari API: laporan menunggu, laporan diproses, pengguna terblokir
 * - Tanpa grafik atau elemen dekoratif
 * - Data dari GET /admin/summary
 */

import Button from '@/components/ui/Button'
import Banner from '@/components/ui/Banner'
import Skeleton from '@/components/ui/Skeleton'
import { useAdminSummary } from '@/hooks/useAdminSummary'

export default function AdminSummaryPage() {
  const { summary, isLoading, error, mutate } = useAdminSummary()

  if (error && !summary) {
    return (
      <div style={{ maxWidth: 480 }}>
        <Banner
          variant="error"
          action={
            <Button variant="secondary" onClick={() => mutate()}>
              Coba lagi
            </Button>
          }
        >
          Gagal memuat ringkasan. Periksa koneksimu dan coba lagi.
        </Banner>
      </div>
    )
  }

  return (
    <section aria-labelledby="admin-summary-heading">
      <h1
        id="admin-summary-heading"
        style={{
          fontFamily: 'var(--font-heading)',
          fontSize: 'var(--text-2xl)',
          fontWeight: 700,
          color: 'var(--ink)',
          margin: '0 0 var(--space-5) 0',
        }}
      >
        Ringkasan
      </h1>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: 'var(--space-4)',
        }}
      >
        <StatCard
          label="Laporan menunggu"
          value={summary?.pending_reports ?? null}
          isLoading={isLoading}
          testId="stat-pending-reports"
        />
        <StatCard
          label="Laporan diproses"
          value={summary?.processing_reports ?? null}
          isLoading={isLoading}
          testId="stat-processing-reports"
        />
        <StatCard
          label="Pengguna terblokir"
          value={summary?.blocked_users ?? null}
          isLoading={isLoading}
          testId="stat-blocked-users"
        />
      </div>
    </section>
  )
}

// ---------------------------------------------------------------------------
// StatCard — satu kartu angka tanpa grafik
// ---------------------------------------------------------------------------

interface StatCardProps {
  label: string
  value: number | null
  isLoading: boolean
  testId: string
}

function StatCard({ label, value, isLoading, testId }: StatCardProps) {
  return (
    <div
      style={{
        border: '2px solid var(--ink)',
        borderRadius: 'var(--radius-md)',
        backgroundColor: 'var(--surface)',
        boxShadow: 'var(--shadow-md)',
        padding: 'var(--space-4)',
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-2)',
      }}
    >
      <span
        style={{
          fontFamily: 'var(--font-body)',
          fontSize: 'var(--text-sm)',
          color: 'var(--ink-2)',
          fontWeight: 500,
        }}
      >
        {label}
      </span>

      {isLoading ? (
        <Skeleton shape="rect" height={40} width={80} />
      ) : (
        <span
          data-testid={testId}
          style={{
            fontFamily: 'var(--font-heading)',
            fontSize: 'var(--text-4xl)',
            fontWeight: 800,
            color: 'var(--ink)',
            lineHeight: 1,
          }}
        >
          {value ?? '—'}
        </span>
      )}
    </div>
  )
}
