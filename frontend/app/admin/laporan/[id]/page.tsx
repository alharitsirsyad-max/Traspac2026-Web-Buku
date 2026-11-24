'use client'

/**
 * app/admin/laporan/[id]/page.tsx — Halaman Detail Laporan Admin
 *
 * Requirements: 16.13–16.16
 *
 * - Loads report via useAdminReportDetail
 * - Renders DetailLaporan component
 * - Opens ModalBlokir when "Blokir pengguna ini" is clicked
 * - Back link to /admin/laporan
 */

import { useState, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Button from '@/components/ui/Button'
import Banner from '@/components/ui/Banner'
import { DetailLaporan, DetailLaporanSkeleton } from '@/components/admin/DetailLaporan'
import ModalBlokir from '@/components/admin/ModalBlokir'
import { useAdminReportDetail } from '@/hooks/useAdminReportDetail'
import type { ReportStatus, StoryStatus, MessageStatus } from '@/types/api'

export default function AdminDetailLaporanPage() {
  const params = useParams()
  const router = useRouter()
  const reportId = typeof params.id === 'string' ? params.id : ''

  const { report, isLoading, error, mutate, updateReportStatus, updateStoryStatus, updateMessageStatus } =
    useAdminReportDetail(reportId)

  const [blokirTarget, setBlokirTarget] = useState<{ userId: string; userName: string } | null>(
    null
  )

  const handleUpdateReportStatus = useCallback(
    (toStatus: ReportStatus) => updateReportStatus(toStatus),
    [updateReportStatus]
  )

  const handleUpdateStoryStatus = useCallback(
    (storyId: string, status: StoryStatus) => updateStoryStatus(storyId, status),
    [updateStoryStatus]
  )

  const handleUpdateMessageStatus = useCallback(
    (messageId: string, status: MessageStatus) => updateMessageStatus(messageId, status),
    [updateMessageStatus]
  )

  const handleBlockUser = useCallback((userId: string, userName: string) => {
    setBlokirTarget({ userId, userName })
  }, [])

  const handleBlokirSuccess = useCallback(() => {
    setBlokirTarget(null)
    mutate()
  }, [mutate])

  return (
    <div style={{ maxWidth: 800, margin: '0 auto' }}>
      {/* Back button */}
      <div style={{ marginBottom: 'var(--space-5)' }}>
        <Button variant="ghost" onClick={() => router.push('/admin/laporan')}>
          ← Kembali ke daftar laporan
        </Button>
      </div>

      {/* Loading */}
      {isLoading && <DetailLaporanSkeleton />}

      {/* Error */}
      {error && !isLoading && (
        <div style={{ maxWidth: 480 }}>
          <Banner
            variant="error"
            action={
              <Button variant="secondary" onClick={() => mutate()}>
                Coba lagi
              </Button>
            }
          >
            Gagal memuat detail laporan. Periksa koneksimu dan coba lagi.
          </Banner>
        </div>
      )}

      {/* Content */}
      {!isLoading && !error && report && (
        <DetailLaporan
          report={report}
          onUpdateReportStatus={handleUpdateReportStatus}
          onUpdateStoryStatus={handleUpdateStoryStatus}
          onUpdateMessageStatus={handleUpdateMessageStatus}
          onBlockUser={handleBlockUser}
        />
      )}

      {/* ModalBlokir */}
      {blokirTarget && (
        <ModalBlokir
          userId={blokirTarget.userId}
          userName={blokirTarget.userName}
          isOpen={true}
          onClose={() => setBlokirTarget(null)}
          onSuccess={handleBlokirSuccess}
        />
      )}
    </div>
  )
}
