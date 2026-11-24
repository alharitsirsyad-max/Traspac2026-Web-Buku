/**
 * hooks/useNotifications.ts — SWR hooks for notifications
 *
 * Requirements: 15.1–15.8
 * - Polls GET /notifications/unread-count every 45 seconds (Req 15.1–15.2)
 * - Pauses polling when tab is inactive (refreshWhenHidden: false)
 * - Returns unreadCount for the aria-live="polite" bell badge (task 32)
 * - Provides useNotificationList for fetching latest N notifications (Req 15.3–15.4)
 * - Provides useNotificationPage for full cursor-paginated list (Req 15.7–15.8)
 */

import { useState, useCallback, useEffect } from 'react'
import useSWR from 'swr'
import { api } from '@/lib/api'
import type { Notification } from '@/types/api'

// ─── Unread count (polling) ────────────────────────────────────────────────

async function fetchUnreadCount(): Promise<number> {
  const response = await api.get<{ count: number }>('/notifications/unread-count')
  return response.data.count
}

export interface UseNotificationsResult {
  unreadCount: number
  isLoading: boolean
  error: unknown
  mutate: () => void
}

export function useNotifications(): UseNotificationsResult {
  const { data, isLoading, error, mutate } = useSWR<number>(
    '/notifications/unread-count',
    fetchUnreadCount,
    {
      refreshInterval: 45_000,
      refreshWhenHidden: false,
      revalidateOnFocus: false,
    }
  )

  return {
    unreadCount: data ?? 0,
    isLoading,
    error,
    mutate,
  }
}

// ─── Notification list (dropdown, limit 5) ─────────────────────────────────

async function fetchNotificationList(): Promise<Notification[]> {
  const response = await api.get<{ items: Notification[]; next_cursor: string | null }>('/notifications', { limit: 5 })
  return response.data.items ?? []
}

export interface UseNotificationListResult {
  notifications: Notification[]
  isLoading: boolean
  error: unknown
  mutate: () => void
}

export function useNotificationList(): UseNotificationListResult {
  const { data, isLoading, error, mutate } = useSWR<Notification[]>(
    '/notifications?limit=5',
    fetchNotificationList,
    {
      revalidateOnFocus: false,
    }
  )

  return {
    notifications: data ?? [],
    isLoading,
    error,
    mutate,
  }
}

// ─── Full notification page (cursor pagination) ────────────────────────────

const PAGE_LIMIT = 20

interface NotificationPageResponse {
  data: Notification[]
  meta: { next_cursor: string | null }
}

async function fetchNotificationsPage(cursor: string | null): Promise<NotificationPageResponse> {
  const params: Record<string, string | number> = { limit: PAGE_LIMIT }
  if (cursor !== null) params.cursor = cursor
  const response = await api.get<{ items: Notification[]; next_cursor: string | null }>('/notifications', params)
  return {
    data: response.data.items ?? [],
    meta: { next_cursor: response.data.next_cursor ?? null },
  }
}

export interface UseNotificationPageResult {
  notifications: Notification[]
  isLoading: boolean
  error: unknown
  hasMore: boolean
  loadMore: () => Promise<void>
  markAllRead: () => Promise<void>
  mutate: () => void
}

export function useNotificationPage(): UseNotificationPageResult {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<unknown>(null)
  const [nextCursor, setNextCursor] = useState<string | null>(null)
  const [hasMore, setHasMore] = useState(false)

  const fetchFirstPage = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const result = await fetchNotificationsPage(null)
      setNotifications(result.data)
      setNextCursor(result.meta.next_cursor)
      setHasMore(result.meta.next_cursor !== null)
    } catch (err) {
      setError(err)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchFirstPage()
  }, [fetchFirstPage])

  const loadMore = useCallback(async () => {
    if (!hasMore || nextCursor === null) return
    setIsLoading(true)
    try {
      const result = await fetchNotificationsPage(nextCursor)
      setNotifications((prev) => [...prev, ...result.data])
      setNextCursor(result.meta.next_cursor)
      setHasMore(result.meta.next_cursor !== null)
    } finally {
      setIsLoading(false)
    }
  }, [hasMore, nextCursor])

  const markAllRead = useCallback(async () => {
    await api.post('/notifications/read-all')
    // Reset and re-fetch from start
    setNotifications([])
    setNextCursor(null)
    setHasMore(false)
    await fetchFirstPage()
  }, [fetchFirstPage])

  const mutate = useCallback(() => {
    fetchFirstPage()
  }, [fetchFirstPage])

  return { notifications, isLoading, error, hasMore, loadMore, markAllRead, mutate }
}
