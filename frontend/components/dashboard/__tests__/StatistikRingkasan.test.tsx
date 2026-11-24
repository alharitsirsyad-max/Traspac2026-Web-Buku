/**
 * Tests for StatistikRingkasan component
 * Requirements: 13.6
 */

import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import StatistikRingkasan from '@/components/dashboard/StatistikRingkasan'
import type { DashboardStats } from '@/types/api'

const STATS_FIXTURE: DashboardStats = {
  total_readers: 142,
  weighted_avg_rating: 4.3,
  unread_message_count: 7,
}

describe('StatistikRingkasan', () => {
  it('renders all 3 stat numbers from props', () => {
    render(<StatistikRingkasan stats={STATS_FIXTURE} isLoading={false} />)

    expect(screen.getByText('142')).toBeTruthy()
    expect(screen.getByText('7')).toBeTruthy()
    // rating formatted to 1 decimal
    expect(screen.getByText('4.3')).toBeTruthy()
  })

  it('renders stat labels', () => {
    render(<StatistikRingkasan stats={STATS_FIXTURE} isLoading={false} />)

    expect(screen.getByText('pembaca')).toBeTruthy()
    expect(screen.getByText('rata-rata bintang')).toBeTruthy()
    expect(screen.getByText('pesan belum dibaca')).toBeTruthy()
  })

  it('formats weighted_avg_rating to 1 decimal place', () => {
    const stats: DashboardStats = { ...STATS_FIXTURE, weighted_avg_rating: 3.666 }
    render(<StatistikRingkasan stats={stats} isLoading={false} />)

    expect(screen.getByText('3.7')).toBeTruthy()
  })

  it('shows "—" for null weighted_avg_rating', () => {
    const stats: DashboardStats = { ...STATS_FIXTURE, weighted_avg_rating: null }
    render(<StatistikRingkasan stats={stats} isLoading={false} />)

    expect(screen.getByText('—')).toBeTruthy()
  })

  it('shows "0" gracefully for zero values', () => {
    const stats: DashboardStats = {
      total_readers: 0,
      weighted_avg_rating: 0,
      unread_message_count: 0,
    }
    render(<StatistikRingkasan stats={stats} isLoading={false} />)

    // Two "0" values (total_readers and unread_message_count) + "0.0" for rating
    const zeros = screen.getAllByText('0')
    expect(zeros.length).toBe(2)
    expect(screen.getByText('0.0')).toBeTruthy()
  })

  it('shows skeleton blocks when isLoading is true', () => {
    render(<StatistikRingkasan stats={null} isLoading={true} />)

    // Stat numbers should not appear
    expect(screen.queryByText('142')).toBeNull()
    expect(screen.queryByText('pembaca')).toBeNull()

    // Skeleton elements are aria-hidden
    const skeletons = document.querySelectorAll('[aria-hidden="true"]')
    expect(skeletons.length).toBe(3)
  })

  it('shows skeleton when stats is null even if isLoading is false', () => {
    render(<StatistikRingkasan stats={null} isLoading={false} />)

    expect(screen.queryByText('pembaca')).toBeNull()
    const skeletons = document.querySelectorAll('[aria-hidden="true"]')
    expect(skeletons.length).toBe(3)
  })

  it('renders no decorative icons', () => {
    render(<StatistikRingkasan stats={STATS_FIXTURE} isLoading={false} />)

    // SVG icons would appear as <svg> elements; none should be present
    const svgs = document.querySelectorAll('svg')
    expect(svgs.length).toBe(0)
  })
})
