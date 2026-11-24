/**
 * hooks/useMe.ts — SWR hook for the current authenticated user
 *
 * Requirements: 4.7
 * - Calls GET /me
 * - Returns me, isLoading, error, mutate, hasPendingSanction
 * - Handles 401 gracefully: returns me: null without throwing
 * - Does NOT redirect automatically — caller decides what to do
 */

import useSWR from 'swr'
import { api, AppError } from '@/lib/api'
import type { Me, PendingSanction } from '@/types/api'

interface MeResponse {
  user: Me
  pending_sanction: PendingSanction | null
}

async function fetchMe(): Promise<Me | null> {
  try {
    const response = await api.get<MeResponse>('/me')
    const { user, pending_sanction } = response.data
    return { ...user, pending_sanction }
  } catch (err) {
    // 401 Unauthorized → not logged in; return null instead of throwing
    if (err instanceof AppError && err.statusCode === 401) {
      return null
    }
    throw err
  }
}

export interface UseMeResult {
  me: Me | null
  isLoading: boolean
  error: unknown
  mutate: () => void
  hasPendingSanction: boolean
}

export function useMe(): UseMeResult {
  const { data, isLoading, error, mutate } = useSWR<Me | null>('/me', fetchMe, {
    // Don't revalidate on focus for auth — reduces noise
    revalidateOnFocus: false,
  })

  const me = data ?? null
  const hasPendingSanction = me?.pending_sanction != null

  return {
    me,
    isLoading,
    error,
    mutate,
    hasPendingSanction,
  }
}
