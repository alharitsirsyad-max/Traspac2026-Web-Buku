/**
 * components/admin/TabelLaporan.tsx
 *
 * Requirements: 16.11–16.12
 *
 * Desktop (≥768px): table with columns — tanggal, jenis, alasan (chip), pelapor, status.
 * Mobile (<768px):  card list, one card per report.
 *
 * All values come from CSS tokens — no raw hex/px.
 */

'use client'

import Skeleton from '@/components/ui/Skeleton'
import type { AdminReport, ReportStatus, ReportTargetType, ReportReason } from '@/types/api'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

const TARGET_TYPE_LABEL: Record<ReportTargetType, string> = {
  story: 'Cerita',
  message: 'Pesan',
}

const REASON_LABEL: Record<ReportReason, string> = {
  spam: 'Spam',
  adult_content: 'Konten dewasa',
  hate_speech: 'SARA',
  violence: 'Kekerasan',
  harassment: 'Pelecehan',
  plagiarism: 'Plagiarisme',
  personal_data: 'Data pribadi',
  other: 'Lainnya',
}

const STATUS_LABEL: Record<ReportStatus, string> = {
  pending: 'Menunggu',
  processing: 'Diproses',
  resolved: 'Selesai',
}

const STATUS_BG: Record<ReportStatus, string> = {
  pending: 'var(--tint-kunyit)',
  processing: 'var(--tint-langit)',
  resolved: 'var(--tint-daun)',
}

// ─── Small atoms ──────────────────────────────────────────────────────────────

interface ReasonChipsProps {
  reasons: ReportReason[]
}

function ReasonChips({ reasons }: ReasonChipsProps) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-1)' }}>
      {reasons.map((r) => (
        <span
          key={r}
          style={{
            display: 'inline-block',
            padding: '2px 6px',
            border: '2px solid var(--ink)',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: 'var(--sunken)',
            fontFamily: 'var(--font-body)',
            fontSize: 'var(--text-xs)',
            fontWeight: 500,
            color: 'var(--ink)',
            whiteSpace: 'nowrap',
          }}
        >
          {REASON_LABEL[r] ?? r}
        </span>
      ))}
    </div>
  )
}

interface StatusBadgeProps {
  status: ReportStatus
}

function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <span
      style={{
        display: 'inline-block',
        padding: '2px 8px',
        border: '2px solid var(--ink)',
        borderRadius: 'var(--radius-sm)',
        backgroundColor: STATUS_BG[status],
        fontFamily: 'var(--font-body)',
        fontSize: 'var(--text-xs)',
        fontWeight: 600,
        color: 'var(--ink)',
        whiteSpace: 'nowrap',
      }}
    >
      {STATUS_LABEL[status]}
    </span>
  )
}

// ─── Skeleton placeholders ────────────────────────────────────────────────────

function SkeletonRows() {
  return (
    <>
      {Array.from({ length: 5 }).map((_, i) => (
        <tr key={i}>
          {Array.from({ length: 5 }).map((__, j) => (
            <td
              key={j}
              style={{
                padding: 'var(--space-3) var(--space-4)',
                borderBottom: '1px solid var(--ink)',
              }}
            >
              <Skeleton shape="rect" height={20} width={j === 2 ? 120 : 80} />
            </td>
          ))}
        </tr>
      ))}
    </>
  )
}

function SkeletonCards() {
  return (
    <>
      {Array.from({ length: 4 }).map((_, i) => (
        <div
          key={i}
          style={{
            border: '2px solid var(--ink)',
            borderRadius: 'var(--radius-md)',
            backgroundColor: 'var(--surface)',
            padding: 'var(--space-4)',
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-2)',
          }}
        >
          <Skeleton shape="rect" height={16} width={100} />
          <Skeleton shape="rect" height={20} width={160} />
          <Skeleton shape="rect" height={16} width={80} />
        </div>
      ))}
    </>
  )
}

// ─── Desktop table ────────────────────────────────────────────────────────────

interface TableProps {
  reports: AdminReport[]
  isLoading: boolean
  onRowClick: (reportId: string) => void
}

function DesktopTable({ reports, isLoading, onRowClick }: TableProps) {
  const thStyle: React.CSSProperties = {
    padding: 'var(--space-3) var(--space-4)',
    textAlign: 'left',
    fontFamily: 'var(--font-body)',
    fontSize: 'var(--text-sm)',
    fontWeight: 600,
    color: 'var(--ink)',
    borderBottom: '2px solid var(--ink)',
    whiteSpace: 'nowrap',
  }

  const tdStyle: React.CSSProperties = {
    padding: 'var(--space-3) var(--space-4)',
    borderBottom: '1px solid var(--ink)',
    fontFamily: 'var(--font-body)',
    fontSize: 'var(--text-sm)',
    color: 'var(--ink)',
  }

  return (
    <div style={{ overflowX: 'auto' }}>
      <table
        style={{
          width: '100%',
          borderCollapse: 'collapse',
          border: '2px solid var(--ink)',
          borderRadius: 'var(--radius-md)',
          backgroundColor: 'var(--surface)',
          boxShadow: 'var(--shadow-md)',
        }}
        aria-label="Daftar laporan"
      >
        <thead>
          <tr style={{ backgroundColor: 'var(--sunken)' }}>
            <th style={thStyle}>Tanggal</th>
            <th style={thStyle}>Jenis</th>
            <th style={thStyle}>Alasan</th>
            <th style={thStyle}>Pelapor</th>
            <th style={thStyle}>Status</th>
          </tr>
        </thead>
        <tbody>
          {isLoading ? (
            <SkeletonRows />
          ) : (
            reports.map((report) => (
              <tr
                key={report.id}
                onClick={() => onRowClick(report.id)}
                style={{ cursor: 'pointer' }}
                onMouseEnter={(e) => {
                  ;(e.currentTarget as HTMLTableRowElement).style.backgroundColor =
                    'var(--link-tint)'
                }}
                onMouseLeave={(e) => {
                  ;(e.currentTarget as HTMLTableRowElement).style.backgroundColor = ''
                }}
              >
                <td style={{ ...tdStyle, whiteSpace: 'nowrap', color: 'var(--ink-2)' }}>
                  {formatDate(report.created_at)}
                </td>

                <td style={tdStyle}>
                  <span
                    style={{
                      display: 'inline-block',
                      padding: '2px 8px',
                      border: '2px solid var(--ink)',
                      borderRadius: 'var(--radius-sm)',
                      backgroundColor: 'var(--surface)',
                      fontFamily: 'var(--font-body)',
                      fontSize: 'var(--text-xs)',
                      fontWeight: 600,
                      color: 'var(--ink)',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {TARGET_TYPE_LABEL[report.target_type]}
                  </span>
                </td>

                <td style={tdStyle}>
                  <ReasonChips reasons={report.reasons} />
                </td>

                <td style={{ ...tdStyle, color: 'var(--ink-2)' }}>
                  {report.reporter.display_name}
                </td>

                <td style={tdStyle}>
                  <StatusBadge status={report.status} />
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}

// ─── Mobile card list ─────────────────────────────────────────────────────────

interface CardListProps {
  reports: AdminReport[]
  isLoading: boolean
  onCardClick: (reportId: string) => void
}

function MobileCardList({ reports, isLoading, onCardClick }: CardListProps) {
  if (isLoading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
        <SkeletonCards />
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
      {reports.map((report) => (
        <button
          key={report.id}
          onClick={() => onCardClick(report.id)}
          style={{
            display: 'block',
            width: '100%',
            textAlign: 'left',
            border: '2px solid var(--ink)',
            borderRadius: 'var(--radius-md)',
            backgroundColor: 'var(--surface)',
            boxShadow: 'var(--shadow-sm)',
            padding: 'var(--space-4)',
            cursor: 'pointer',
          }}
        >
          {/* Top row: type badge + date + status */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 'var(--space-2)',
              marginBottom: 'var(--space-2)',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
              <span
                style={{
                  display: 'inline-block',
                  padding: '2px 8px',
                  border: '2px solid var(--ink)',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'var(--surface)',
                  fontFamily: 'var(--font-body)',
                  fontSize: 'var(--text-xs)',
                  fontWeight: 600,
                  color: 'var(--ink)',
                }}
              >
                {TARGET_TYPE_LABEL[report.target_type]}
              </span>
              <span
                style={{
                  fontFamily: 'var(--font-body)',
                  fontSize: 'var(--text-xs)',
                  color: 'var(--ink-2)',
                }}
              >
                {formatDate(report.created_at)}
              </span>
            </div>
            <StatusBadge status={report.status} />
          </div>

          {/* Reasons */}
          <div style={{ marginBottom: 'var(--space-2)' }}>
            <ReasonChips reasons={report.reasons} />
          </div>

          {/* Reporter */}
          <p
            style={{
              margin: 0,
              fontFamily: 'var(--font-body)',
              fontSize: 'var(--text-sm)',
              color: 'var(--ink-2)',
            }}
          >
            Dilaporkan oleh{' '}
            <span style={{ fontWeight: 600, color: 'var(--ink)' }}>
              {report.reporter.display_name}
            </span>
          </p>
        </button>
      ))}
    </div>
  )
}

// ─── Public component ─────────────────────────────────────────────────────────

export interface TabelLaporanProps {
  reports: AdminReport[]
  isLoading: boolean
  onReportClick: (reportId: string) => void
}

export default function TabelLaporan({ reports, isLoading, onReportClick }: TabelLaporanProps) {
  return (
    <>
      {/* Desktop */}
      <div className="tabel-laporan-desktop">
        <DesktopTable reports={reports} isLoading={isLoading} onRowClick={onReportClick} />
      </div>

      {/* Mobile */}
      <div className="tabel-laporan-mobile">
        <MobileCardList reports={reports} isLoading={isLoading} onCardClick={onReportClick} />
      </div>

      <style>{`
        .tabel-laporan-desktop { display: none; }
        .tabel-laporan-mobile  { display: block; }
        @media (min-width: 768px) {
          .tabel-laporan-desktop { display: block; }
          .tabel-laporan-mobile  { display: none; }
        }
      `}</style>
    </>
  )
}
