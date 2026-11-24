/**
 * hooks/useAdminReports.ts — hook for paginated admin report list
 *
 * Requirements: 16.11–16.12
 * - GET /admin/reports with status + target_type filter
 * - Manual "load more" cursor pagination
 * - Filter change resets the accumulated list
 */

import { useState, useEffect, useCallback } from 'react'
import useSWR from 'swr'
import { api } from '@/lib/api'
import type { AdminReport, ReportStatus, ReportTargetType } from '@/types/api'

// ─── Public types ─────────────────────────────────────────────────────────────

export interface AdminReportsFilters {
  status?: ReportStatus | ''
  target_type?: ReportTargetType | ''
  limit?: number
}

export interface UseAdminReportsResult {
  reports: AdminReport[]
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
  reports: AdminReport[]
  nextCursor: string | null
}

function buildFilterKey(filters: AdminReportsFilters): string {
  const { status, target_type, limit } = filters
  return JSON.stringify({
    status: status ?? '',
    target_type: target_type ?? '',
    limit: limit ?? 20,
  })
}

async function fetchReportsPage(filterKey: string): Promise<FetchedPage> {
  const { status, target_type, limit } = JSON.parse(filterKey) as {
    status: string
    target_type: string
    limit: number
  }

  const response = await api.get<AdminReport[]>('/admin/reports', {
    ...(status ? { status } : {}),
    ...(target_type ? { target_type } : {}),
    limit,
  })

  return {
    reports: response.data,
    nextCursor: response.meta?.next_cursor ?? null,
  }
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useAdminReports(filters: AdminReportsFilters = {}): UseAdminReportsResult {
  const filterKey = buildFilterKey(filters)

  const { data, isLoading, error, mutate } = useSWR<FetchedPage>(filterKey, fetchReportsPage, {
    revalidateOnFocus: false,
  })

  const [reports, setReports] = useState<AdminReport[]>([])
  const [nextCursor, setNextCursor] = useState<string | null>(null)
  const [isLoadingMore, setIsLoadingMore] = useState(false)

  // Reset on filter change
  useEffect(() => {
    setReports(data?.reports ?? [])
    setNextCursor(data?.nextCursor ?? null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterKey])

  // Sync when SWR data arrives or revalidates
  useEffect(() => {
    if (data) {
      setReports(data.reports)
      setNextCursor(data.nextCursor)
    }
  }, [data])

  const loadMore = useCallback(() => {
    if (!nextCursor || isLoadingMore) return

    setIsLoadingMore(true)

    const { status, target_type, limit } = JSON.parse(filterKey) as {
      status: string
      target_type: string
      limit: number
    }

    api
      .get<AdminReport[]>('/admin/reports', {
        cursor: nextCursor,
        ...(status ? { status } : {}),
        ...(target_type ? { target_type } : {}),
        limit,
      })
      .then((response) => {
        setReports((prev) => [...prev, ...response.data])
        setNextCursor(response.meta?.next_cursor ?? null)
      })
      .finally(() => {
        setIsLoadingMore(false)
      })
  }, [filterKey, nextCursor, isLoadingMore])

  return {
    reports,
    nextCursor,
    isLoading,
    isLoadingMore,
    error,
    loadMore,
    hasMore: nextCursor !== null,
    mutate,
  }
}
