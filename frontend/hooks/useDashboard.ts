/**
 * hooks/useDashboard.ts — SWR hook for the author dashboard
 *
 * Requirements: 13.1
 * - Calls GET /me/dashboard for stats + stories list
 * - Returns dashboard, isLoading, error, mutate
 * - When not authenticated (401), returns dashboard: null without throwing
 */

import useSWR from 'swr'
import { api, AppError } from '@/lib/api'
import type { Dashboard, DashboardStoryRow } from '@/types/api'

interface DashboardResponse {
  stories: DashboardStoryRow[]
}

async function fetchDashboard(): Promise<Dashboard | null> {
  try {
    const response = await api.get<DashboardResponse>('/me/dashboard')
    return response.data
  } catch (err) {
    // 401 Unauthorized → not logged in; return null instead of throwing
    if (err instanceof AppError && err.statusCode === 401) {
      return null
    }
    throw err
  }
}

export interface UseDashboardResult {
  dashboard: Dashboard | null
  isLoading: boolean
  error: unknown
  mutate: () => void
}

export function useDashboard(): UseDashboardResult {
  const { data, isLoading, error, mutate } = useSWR<Dashboard | null>(
    '/me/dashboard',
    fetchDashboard,
    {
      revalidateOnFocus: false,
    }
  )

  return {
    dashboard: data ?? null,
    isLoading,
    error,
    mutate,
  }
}
