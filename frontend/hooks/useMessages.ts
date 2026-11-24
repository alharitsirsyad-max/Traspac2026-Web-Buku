/**
 * hooks/useMessages.ts — Fetch paginated messages for a story box
 *
 * Requirements: 11.1–11.7
 * - GET /stories/:publicId/messages with cursor pagination
 * - loadMore() appends next page to accumulated list
 * - markRead() → POST /stories/:publicId/messages/read (called by author on mount)
 */

import { useState, useEffect, useCallback } from 'react'
import { api } from '@/lib/api'
import type { Message } from '@/types/api'

export interface UseMessagesResult {
  messages: Message[]
  nextCursor: string | null
  isLoading: boolean
  isLoadingMore: boolean
  error: unknown
  loadMore: () => void
  hasMore: boolean
  markRead: () => Promise<void>
  retry: () => void
}

const PAGE_LIMIT = 20

export function useMessages(publicId: string): UseMessagesResult {
  const [messages, setMessages] = useState<Message[]>([])
  const [nextCursor, setNextCursor] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [error, setError] = useState<unknown>(null)

  const fetchFirstPage = useCallback(() => {
    if (!publicId) return

    setIsLoading(true)
    setError(null)

    api
      .get<{ items: Message[]; next_cursor: string | null }>(`/stories/${publicId}/messages`, { limit: PAGE_LIMIT })
      .then((response) => {
        setMessages(response.data.items ?? [])
        setNextCursor(response.data.next_cursor ?? null)
      })
      .catch((err) => {
        setError(err)
      })
      .finally(() => {
        setIsLoading(false)
      })
  }, [publicId])

  // Initial fetch
  useEffect(() => {
    fetchFirstPage()
  }, [fetchFirstPage])

  const loadMore = useCallback(() => {
    if (!nextCursor || isLoadingMore) return

    setIsLoadingMore(true)

    api
      .get<{ items: Message[]; next_cursor: string | null }>(`/stories/${publicId}/messages`, {
        cursor: nextCursor,
        limit: PAGE_LIMIT,
      })
      .then((response) => {
        setMessages((prev) => [...prev, ...(response.data.items ?? [])])
        setNextCursor(response.data.next_cursor ?? null)
      })
      .catch((err) => {
        setError(err)
      })
      .finally(() => {
        setIsLoadingMore(false)
      })
  }, [publicId, nextCursor, isLoadingMore])

  const markRead = useCallback(async () => {
    await api.post(`/stories/${publicId}/messages/read`)
  }, [publicId])

  return {
    messages,
    nextCursor,
    isLoading,
    isLoadingMore,
    error,
    loadMore,
    hasMore: nextCursor !== null,
    markRead,
    retry: fetchFirstPage,
  }
}
