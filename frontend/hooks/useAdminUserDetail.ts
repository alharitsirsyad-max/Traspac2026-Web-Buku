/**
 * hooks/useAdminUserDetail.ts — hook for a single admin user detail
 *
 * Requirements: 16.4–16.7
 * - GET /admin/users/:id
 * - Returns full user profile, stories, sanction history
 * - Exposes revokeSanction() → DELETE /admin/sanctions/:id
 */

import useSWR from 'swr'
import { api } from '@/lib/api'
import type { AdminUserDetail } from '@/types/api'

// ─── Fetcher ──────────────────────────────────────────────────────────────────

async function fetchUserDetail(userId: string): Promise<AdminUserDetail> {
  const response = await api.get<AdminUserDetail>(`/admin/users/${userId}`)
  return response.data
}

// ─── Public interface ─────────────────────────────────────────────────────────

export interface UseAdminUserDetailResult {
  user: AdminUserDetail | null
  isLoading: boolean
  error: unknown
  mutate: () => void
  revokeSanction: (sanctionId: string) => Promise<void>
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useAdminUserDetail(userId: string): UseAdminUserDetailResult {
  const { data, isLoading, error, mutate } = useSWR<AdminUserDetail>(
    userId ? `admin-user-${userId}` : null,
    () => fetchUserDetail(userId),
    { revalidateOnFocus: false }
  )

  async function revokeSanction(sanctionId: string): Promise<void> {
    await api.delete(`/admin/sanctions/${sanctionId}`)
    await mutate()
  }

  return {
    user: data ?? null,
    isLoading,
    error,
    mutate,
    revokeSanction,
  }
}
