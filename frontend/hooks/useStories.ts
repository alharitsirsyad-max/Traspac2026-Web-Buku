/**
 * hooks/useStories.ts — SWR hook for fetching paginated stories
 *
 * Requirements: 8.1
 * - Calls GET /stories with params: cursor, limit, genre, age, q, sort
 * - Cursor pagination: state nextCursor, function loadMore()
 * - loadMore() appends to accumulated stories list (manual "Muat lebih banyak")
 * - Filter change resets accumulated stories
 */

import { useState, useEffect, useCallback } from 'react'
import useSWR from 'swr'
import { api } from '@/lib/api'
import type { Story } from '@/types/api'

export interface StoriesFilters {
  cursor?: string | null
  limit?: number
  genre?: number
  age?: number
  q?: string
  sort?: 'newest' | 'top_rated'
}

export interface UseStoriesResult {
  stories: Story[]
  nextCursor: string | null
  isLoading: boolean
  isLoadingMore: boolean
  error: unknown
  loadMore: () => void
  hasMore: boolean
  retry: () => void
}

interface FetchedPage {
  stories: Story[]
  nextCursor: string | null
}

/**
 * Build a stable filter key (excluding cursor — cursor is managed locally).
 */
function buildFilterKey(filters?: StoriesFilters): string {
  if (!filters) return '{}'
  const { cursor: _cursor, ...rest } = filters
  return JSON.stringify(rest)
}

async function fetchStoriesPage(filterKey: string): Promise<FetchedPage> {
  const filters = JSON.parse(filterKey) as Omit<StoriesFilters, 'cursor'>
  const response = await api.get<{ items: Story[]; next_cursor: string | null }>('/stories', {
    limit: filters.limit,
    genre: filters.genre,
    age: filters.age,
    q: filters.q,
    sort: filters.sort,
  })
  return {
    stories: response.data.items ?? [],
    nextCursor: response.data.next_cursor ?? null,
  }
}

export function useStories(filters?: StoriesFilters): UseStoriesResult {
  const filterKey = buildFilterKey(filters)

  const { data, isLoading, error, mutate } = useSWR<FetchedPage>(filterKey, fetchStoriesPage, {
    revalidateOnFocus: false,
  })

  const [accumulatedStories, setAccumulatedStories] = useState<Story[]>([])
  const [nextCursor, setNextCursor] = useState<string | null>(null)
  const [isLoadingMore, setIsLoadingMore] = useState(false)

  // When filter key changes, reset accumulated state and sync from SWR data
  useEffect(() => {
    setAccumulatedStories(data?.stories ?? [])
    setNextCursor(data?.nextCursor ?? null)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterKey])

  // When SWR data first arrives (or revalidates), sync into accumulated state
  useEffect(() => {
    if (data) {
      setAccumulatedStories(data.stories)
      setNextCursor(data.nextCursor)
    }
  }, [data])

  const loadMore = useCallback(() => {
    if (!nextCursor || isLoadingMore) return

    setIsLoadingMore(true)

    const filters = JSON.parse(filterKey) as Omit<StoriesFilters, 'cursor'>

    api
      .get<{ items: Story[]; next_cursor: string | null }>('/stories', {
        cursor: nextCursor,
        limit: filters.limit,
        genre: filters.genre,
        age: filters.age,
        q: filters.q,
        sort: filters.sort,
      })
      .then((response) => {
        setAccumulatedStories((prev) => [...prev, ...(response.data.items ?? [])])
        setNextCursor(response.data.next_cursor ?? null)
      })
      .finally(() => {
        setIsLoadingMore(false)
      })
  }, [filterKey, nextCursor, isLoadingMore])

  return {
    stories: accumulatedStories,
    nextCursor,
    isLoading,
    isLoadingMore,
    error,
    loadMore,
    hasMore: nextCursor !== null,
    retry: mutate,
  }
}
