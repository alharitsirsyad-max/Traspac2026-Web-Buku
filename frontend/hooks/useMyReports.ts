/**
 * hooks/useMyReports.ts — SWR hook for the user's submitted reports
 *
 * Requirements: 13.10
 * - Calls GET /me/reports for the list of reports made by the current user
 * - Returns reports, isLoading, error, mutate
 * - When not authenticated (401), returns reports: [] without throwing
 *
 * Note: GET /me/reports endpoint is a placeholder — backend implementation
 * will be added later. The hook is ready when the endpoint becomes available.
 */

import useSWR from 'swr'
import { api, AppError } from '@/lib/api'
import type { Report } from '@/types/api'

async function fetchMyReports(): Promise<Report[] | null> {
  try {
    const response = await api.get<Report[]>('/me/reports')
    return response.data
  } catch (err) {
    // 401 Unauthorized → not logged in; return null instead of throwing
    if (err instanceof AppError && err.statusCode === 401) {
      return null
    }
    throw err
  }
}

export interface UseMyReportsResult {
  reports: Report[]
  isLoading: boolean
  error: unknown
  mutate: () => void
}

export function useMyReports(): UseMyReportsResult {
  const { data, isLoading, error, mutate } = useSWR<Report[] | null>(
    '/me/reports',
    fetchMyReports,
    {
      revalidateOnFocus: false,
    }
  )

  return {
    reports: data ?? [],
    isLoading,
    error,
    mutate,
  }
}
