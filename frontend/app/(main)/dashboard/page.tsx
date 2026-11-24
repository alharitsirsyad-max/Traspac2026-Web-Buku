'use client'

/**
 * Halaman Dashboard (/dashboard)
 *
 * Requirements: 13.1–13.10
 *
 * Layout:
 *   1. ProfilRingkas  — avatar + nama + bio + tombol ubah profil
 *   2. StatistikRingkasan — 3 angka statistik
 *   3. Tabs: Cerita saya | Laporan saya
 *      - Cerita saya: DaftarCeritaDashboard + tombol Unggah → ModalUnggah
 *      - Laporan saya: DaftarLaporanDashboard
 */

import { useState } from 'react'
import ProfilRingkas from '@/components/dashboard/ProfilRingkas'
import StatistikRingkasan from '@/components/dashboard/StatistikRingkasan'
import DaftarCeritaDashboard from '@/components/dashboard/DaftarCeritaDashboard'
import DaftarLaporanDashboard from '@/components/dashboard/DaftarLaporanDashboard'
import ModalUnggah from '@/components/cerita/ModalUnggah'
import Button from '@/components/ui/Button'
import Banner from '@/components/ui/Banner'
import { useDashboard } from '@/hooks/useDashboard'
import { useMe } from '@/hooks/useMe'
import { useMyReports } from '@/hooks/useMyReports'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type TabId = 'cerita' | 'laporan'

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function DashboardPage() {
  const { dashboard, isLoading: isDashboardLoading, error: dashboardError, mutate } = useDashboard()
  const { me, isLoading: isMeLoading } = useMe()
  const { reports, isLoading: isReportsLoading } = useMyReports()

  const [activeTab, setActiveTab] = useState<TabId>('cerita')
  const [modalUnggahOpen, setModalUnggahOpen] = useState(false)

  // --- Error state ----------------------------------------------------------

  if (dashboardError && !dashboard) {
    return (
      <main
        style={{
          maxWidth: 800,
          margin: '0 auto',
          padding: 'var(--space-6) var(--space-4)',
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
          Gagal memuat dashboard. Periksa koneksimu dan coba lagi.
        </Banner>
      </main>
    )
  }

  // --- Normal render --------------------------------------------------------

  const stats = dashboard?.stats ?? null
  const stories = dashboard?.stories ?? []

  return (
    <main
      style={{
        maxWidth: 800,
        margin: '0 auto',
        padding: 'var(--space-6) var(--space-4)',
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-6)',
      }}
    >
      {/* Zone 1: Profil */}
      {!isMeLoading && me && (
        <ProfilRingkas me={me} onProfileUpdated={() => mutate()} />
      )}

      {/* Zone 2: Statistik */}
      <StatistikRingkasan
        stats={stats}
        isLoading={isDashboardLoading}
      />

      {/* Zone 3: Tabs */}
      <div>
        {/* Tab bar */}
        <div
          role="tablist"
          aria-label="Dashboard tabs"
          style={{
            display: 'flex',
            borderBottom: '2px solid var(--ink)',
            marginBottom: 'var(--space-4)',
          }}
        >
          <TabButton
            id="cerita"
            label="Cerita saya"
            isActive={activeTab === 'cerita'}
            onClick={() => setActiveTab('cerita')}
          />
          <TabButton
            id="laporan"
            label="Laporan saya"
            isActive={activeTab === 'laporan'}
            onClick={() => setActiveTab('laporan')}
          />
        </div>

        {/* Tab panels */}
        {activeTab === 'cerita' && (
          <div role="tabpanel" aria-labelledby="tab-cerita">
            <DaftarCeritaDashboard
              stories={stories}
              isLoading={isDashboardLoading}
              onUpload={() => setModalUnggahOpen(true)}
            />
          </div>
        )}

        {activeTab === 'laporan' && (
          <div role="tabpanel" aria-labelledby="tab-laporan">
            <DaftarLaporanDashboard
              reports={reports}
              isLoading={isReportsLoading}
            />
          </div>
        )}
      </div>

      {/* Modal Unggah */}
      <ModalUnggah
        open={modalUnggahOpen}
        onClose={() => setModalUnggahOpen(false)}
      />
    </main>
  )
}

// ---------------------------------------------------------------------------
// TabButton sub-component
// ---------------------------------------------------------------------------

interface TabButtonProps {
  id: TabId
  label: string
  isActive: boolean
  onClick: () => void
}

function TabButton({ id, label, isActive, onClick }: TabButtonProps) {
  return (
    <button
      role="tab"
      id={`tab-${id}`}
      aria-selected={isActive}
      aria-controls={`tabpanel-${id}`}
      onClick={onClick}
      style={{
        fontFamily: 'var(--font-body)',
        fontSize: 'var(--text-base)',
        fontWeight: isActive ? 700 : 400,
        color: isActive ? 'var(--ink)' : 'var(--ink-2)',
        background: 'none',
        border: 'none',
        borderBottom: isActive ? '3px solid var(--ink)' : '3px solid transparent',
        padding: 'var(--space-2) var(--space-4)',
        cursor: 'pointer',
        marginBottom: -2,
        transition: 'color var(--dur-fast) var(--ease)',
      }}
    >
      {label}
    </button>
  )
}
