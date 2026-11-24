/**
 * hooks/useAdminSummary.ts — SWR hook for admin summary counts
 *
 * Requirements: 16.2
 * - Calls GET /admin/summary
 * - Returns pending_reports, processing_reports, blocked_users
 */

import useSWR from 'swr'
import { api, AppError } from '@/lib/api'
import type { AdminSummary } from '@/types/api'

async function fetchAdminSummary(): Promise<AdminSummary> {
  const response = await api.get<AdminSummary>('/admin/summary')
  return response.data
}

export interface UseAdminSummaryResult {
  summary: AdminSummary | null
  isLoading: boolean
  error: unknown
  mutate: () => void
}

export function useAdminSummary(): UseAdminSummaryResult {
  const { data, isLoading, error, mutate } = useSWR<AdminSummary>(
    '/admin/summary',
    fetchAdminSummary,
    {
      revalidateOnFocus: false,
    }
  )

  return {
    summary: data ?? null,
    isLoading,
    error: error instanceof AppError ? error : error,
    mutate,
  }
}
