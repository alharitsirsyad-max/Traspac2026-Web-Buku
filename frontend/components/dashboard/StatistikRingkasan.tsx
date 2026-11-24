'use client'

import Skeleton from '@/components/ui/Skeleton'
import type { DashboardStats } from '@/types/api'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface StatistikRingkasanProps {
  stats: DashboardStats | null
  isLoading: boolean
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Format weighted_avg_rating to 1 decimal, or "—" when null. */
function formatRating(value: number | null): string {
  if (value === null) return '—'
  return value.toFixed(1)
}

// ---------------------------------------------------------------------------
// Sub-component: a single stat item
// ---------------------------------------------------------------------------

interface StatItemProps {
  value: string
  label: string
}

function StatItem({ value, label }: StatItemProps) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        flex: 1,
        gap: 'var(--space-1)',
      }}
    >
      <span
        style={{
          fontFamily: 'var(--font-display)',
          fontSize: 'var(--text-4xl)',
          fontWeight: 800,
          color: 'var(--ink)',
          lineHeight: 1,
        }}
      >
        {value}
      </span>
      <span
        style={{
          fontSize: 'var(--text-sm)',
          color: 'var(--ink-2)',
          textAlign: 'center',
        }}
      >
        {label}
      </span>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function StatistikRingkasan({ stats, isLoading }: StatistikRingkasanProps) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'row',
        gap: 'var(--space-4)',
        padding: 'var(--space-5) 0',
        borderTop: 'var(--border)',
        borderBottom: 'var(--border)',
      }}
    >
      {isLoading || stats === null ? (
        <>
          <div style={{ flex: 1 }}>
            <Skeleton shape="rect" width="60%" height={48} radius="var(--radius-xs)" />
          </div>
          <div style={{ flex: 1 }}>
            <Skeleton shape="rect" width="60%" height={48} radius="var(--radius-xs)" />
          </div>
          <div style={{ flex: 1 }}>
            <Skeleton shape="rect" width="60%" height={48} radius="var(--radius-xs)" />
          </div>
        </>
      ) : (
        <>
          <StatItem
            value={String(stats.total_readers)}
            label="pembaca"
          />
          <StatItem
            value={formatRating(stats.weighted_avg_rating)}
            label="rata-rata bintang"
          />
          <StatItem
            value={String(stats.unread_message_count)}
            label="pesan belum dibaca"
          />
        </>
      )}
    </div>
  )
}

export type { StatistikRingkasanProps }
