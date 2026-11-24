/**
 * hooks/useAdminReportDetail.ts
 *
 * Requirements: 16.13–16.16
 *
 * Fetches a single admin report by ID.
 * Provides mutations:
 *  - updateReportStatus: PATCH /admin/reports/:id/status
 *  - updateStoryStatus:  PATCH /admin/stories/:id/status
 *  - updateMessageStatus: PATCH /admin/messages/:id/status
 */

import useSWR from 'swr'
import { useCallback } from 'react'
import { api } from '@/lib/api'
import type { AdminReport, ReportStatus, StoryStatus, MessageStatus } from '@/types/api'

// ─── Public types ─────────────────────────────────────────────────────────────

export interface UseAdminReportDetailResult {
  report: AdminReport | null
  isLoading: boolean
  error: unknown
  mutate: () => void
  updateReportStatus: (toStatus: ReportStatus) => Promise<void>
  updateStoryStatus: (storyId: string, status: StoryStatus) => Promise<void>
  updateMessageStatus: (messageId: string, status: MessageStatus) => Promise<void>
}

// ─── Fetcher ──────────────────────────────────────────────────────────────────

async function fetchReport(reportId: string): Promise<AdminReport> {
  const response = await api.get<AdminReport>(`/admin/reports/${reportId}`)
  return response.data
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useAdminReportDetail(reportId: string): UseAdminReportDetailResult {
  const { data, isLoading, error, mutate } = useSWR<AdminReport>(
    reportId ? `admin-report-${reportId}` : null,
    () => fetchReport(reportId),
    { revalidateOnFocus: false }
  )

  const updateReportStatus = useCallback(
    async (toStatus: ReportStatus): Promise<void> => {
      await api.patch(`/admin/reports/${reportId}/status`, { to: toStatus })
      await mutate()
    },
    [reportId, mutate]
  )

  const updateStoryStatus = useCallback(
    async (storyId: string, status: StoryStatus): Promise<void> => {
      await api.patch(`/admin/stories/${storyId}/status`, { status })
      await mutate()
    },
    [mutate]
  )

  const updateMessageStatus = useCallback(
    async (messageId: string, status: MessageStatus): Promise<void> => {
      await api.patch(`/admin/messages/${messageId}/status`, { status })
      await mutate()
    },
    [mutate]
  )

  return {
    report: data ?? null,
    isLoading,
    error,
    mutate,
    updateReportStatus,
    updateStoryStatus,
    updateMessageStatus,
  }
}
