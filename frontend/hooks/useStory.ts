/**
 * hooks/useStory.ts — SWR hook for fetching a single story by public ID
 *
 * Requirements: 9.1
 * - Calls GET /stories/:publicId
 * - Returns story, isLoading, error, mutate
 * - Handles 404 gracefully: returns story: null without throwing
 * - When publicId is falsy, passes null as SWR key so fetch is skipped
 */

import useSWR from 'swr'
import { api, AppError } from '@/lib/api'
import type { Story } from '@/types/api'

async function fetchStory(key: string): Promise<Story | null> {
  try {
    const response = await api.get<Story>(key)
    return response.data
  } catch (err) {
    // 404 Not Found → story doesn't exist; return null instead of throwing
    if (err instanceof AppError && err.statusCode === 404) {
      return null
    }
    throw err
  }
}

export interface UseStoryResult {
  story: Story | null
  isLoading: boolean
  error: unknown
  mutate: () => void
}

export function useStory(publicId: string | null | undefined): UseStoryResult {
  const key = publicId ? `/stories/${publicId}` : null

  const { data, isLoading, error, mutate } = useSWR<Story | null>(key, fetchStory, {
    revalidateOnFocus: false,
  })

  return {
    story: data ?? null,
    isLoading,
    error,
    mutate,
  }
}
