/**
 * hooks/useMyIdentity.ts — SWR hook for fetching the current user's identity on a story
 *
 * Requirements: 9.1
 * - Calls GET /stories/:publicId/my-identity
 * - Returns identity, isLoading, error, mutate
 * - All errors are real errors (no special-casing)
 * - When publicId is falsy, passes null as SWR key so fetch is skipped
 */

import useSWR from 'swr'
import { api } from '@/lib/api'
import type { MyIdentity } from '@/types/api'

async function fetchMyIdentity(key: string): Promise<MyIdentity> {
  const response = await api.get<MyIdentity>(key)
  return response.data
}

export interface UseMyIdentityResult {
  identity: MyIdentity | null
  isLoading: boolean
  error: unknown
  mutate: () => void
}

export function useMyIdentity(publicId: string | null | undefined): UseMyIdentityResult {
  const key = publicId ? `/stories/${publicId}/my-identity` : null

  const { data, isLoading, error, mutate } = useSWR<MyIdentity>(key, fetchMyIdentity, {
    revalidateOnFocus: false,
  })

  return {
    identity: data ?? null,
    isLoading,
    error,
    mutate,
  }
}
