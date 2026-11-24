/**
 * hooks/useAdminUsers.ts — hook for paginated admin user list
 *
 * Requirements: 16.3–16.4
 * - GET /admin/users with cursor + search + role filter
 * - Manual "load more" cursor pagination
 * - Filter change resets the accumulated list
 */

import { useState, useEffect, useCallback } from 'react'
import useSWR from 'swr'
import { api } from '@/lib/api'
import type { AdminUser, UserRole } from '@/types/api'

// ─── Public types ─────────────────────────────────────────────────────────────

export interface AdminUsersFilters {
  q?: string
  role?: UserRole | ''
  status?: 'blocked' | 'active' | ''
  limit?: number
}

export interface UseAdminUsersResult {
  users: AdminUser[]
  nextCursor: string | null
  isLoading: boolean
  isLoadingMore: boolean
  error: unknown
  loadMore: () => void
  hasMore: boolean
  mutate: () => void
}

// ─── Internal ─────────────────────────────────────────────────────────────────

interface FetchedPage {
  users: AdminUser[]
  nextCursor: string | null
}

/** Stable cache key — cursor is managed locally, not in the key */
function buildFilterKey(filters: AdminUsersFilters): string {
  const { q, role, status, limit } = filters
  return JSON.stringify({ q: q ?? '', role: role ?? '', status: status ?? '', limit: limit ?? 20 })
}

async function fetchUsersPage(filterKey: string): Promise<FetchedPage> {
  const { q, role, status, limit } = JSON.parse(filterKey) as {
    q: string
    role: string
    status: string
    limit: number
  }

  const response = await api.get<AdminUser[]>('/admin/users', {
    ...(q ? { search: q } : {}),
    ...(role ? { role } : {}),
    ...(status ? { status } : {}),
    limit,
  })

  return {
    users: response.data,
    nextCursor: response.meta?.next_cursor ?? null,
  }
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useAdminUsers(filters: AdminUsersFilters = {}): UseAdminUsersResult {
  const filterKey = buildFilterKey(filters)

  const { data, isLoading, error, mutate } = useSWR<FetchedPage>(filterKey, fetchUsersPage, {
    revalidateOnFocus: false,
  })

  const [users, setUsers] = useState<AdminUser[]>([])
  const [nextCursor, setNextCursor] = useState<string | null>(null)
  const [isLoadingMore, setIsLoadingMore] = useState(false)

  // Reset on filter change
  useEffect(() => {
    setUsers(data?.users ?? [])
    setNextCursor(data?.nextCursor ?? null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterKey])

  // Sync when SWR data arrives or revalidates
  useEffect(() => {
    if (data) {
      setUsers(data.users)
      setNextCursor(data.nextCursor)
    }
  }, [data])

  const loadMore = useCallback(() => {
    if (!nextCursor || isLoadingMore) return

    setIsLoadingMore(true)

    const { q, role, status, limit } = JSON.parse(filterKey) as {
      q: string
      role: string
      status: string
      limit: number
    }

    api
      .get<AdminUser[]>('/admin/users', {
        cursor: nextCursor,
        ...(q ? { search: q } : {}),
        ...(role ? { role } : {}),
        ...(status ? { status } : {}),
        limit,
      })
      .then((response) => {
        setUsers((prev) => [...prev, ...response.data])
        setNextCursor(response.meta?.next_cursor ?? null)
      })
      .finally(() => {
        setIsLoadingMore(false)
      })
  }, [filterKey, nextCursor, isLoadingMore])

  return {
    users,
    nextCursor,
    isLoading,
    isLoadingMore,
    error,
    loadMore,
    hasMore: nextCursor !== null,
    mutate,
  }
}
