/**
 * Tests for DaftarLaporanDashboard component
 * Requirements: 13.10
 */

import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import DaftarLaporanDashboard from '@/components/dashboard/DaftarLaporanDashboard'
import type { Report } from '@/types/api'

const STORY_REPORT: Report = {
  id: 'report-1',
  reporter_id: 'user-1',
  target_type: 'story',
  target_id: 'story-1',
  reasons: ['spam'],
  note: null,
  status: 'pending',
  created_at: '2024-01-15T10:00:00Z',
  updated_at: '2024-01-15T10:00:00Z',
}

const MESSAGE_REPORT: Report = {
  id: 'report-2',
  reporter_id: 'user-1',
  target_type: 'message',
  target_id: 'message-1',
  reasons: ['harassment'],
  note: null,
  status: 'processing',
  created_at: '2024-02-20T12:00:00Z',
  updated_at: '2024-02-21T08:00:00Z',
}

const RESOLVED_REPORT: Report = {
  id: 'report-3',
  reporter_id: 'user-1',
  target_type: 'story',
  target_id: 'story-2',
  reasons: ['hate_speech'],
  note: null,
  status: 'resolved',
  created_at: '2024-03-10T09:00:00Z',
  updated_at: '2024-03-11T10:00:00Z',
}

describe('DaftarLaporanDashboard', () => {
  it('shows skeleton placeholders when loading', () => {
    render(<DaftarLaporanDashboard reports={[]} isLoading={true} />)

    const skeletons = document.querySelectorAll('[aria-hidden="true"]')
    expect(skeletons.length).toBeGreaterThan(0)
    expect(screen.queryByText('Kamu belum membuat laporan.')).toBeNull()
  })

  it('shows empty state text when reports is empty and not loading', () => {
    render(<DaftarLaporanDashboard reports={[]} isLoading={false} />)

    expect(screen.getByText('Kamu belum membuat laporan.')).toBeTruthy()
  })

  it('renders "Cerita" for story target_type', () => {
    render(<DaftarLaporanDashboard reports={[STORY_REPORT]} isLoading={false} />)

    expect(screen.getByText('Cerita')).toBeTruthy()
  })

  it('renders "Pesan" for message target_type', () => {
    render(<DaftarLaporanDashboard reports={[MESSAGE_REPORT]} isLoading={false} />)

    expect(screen.getByText('Pesan')).toBeTruthy()
  })

  it('renders correct status badge text for pending status', () => {
    render(<DaftarLaporanDashboard reports={[STORY_REPORT]} isLoading={false} />)

    expect(screen.getByText('Menunggu')).toBeTruthy()
  })

  it('renders correct status badge text for processing status', () => {
    render(<DaftarLaporanDashboard reports={[MESSAGE_REPORT]} isLoading={false} />)

    expect(screen.getByText('Diproses')).toBeTruthy()
  })

  it('renders correct status badge text for resolved status', () => {
    render(<DaftarLaporanDashboard reports={[RESOLVED_REPORT]} isLoading={false} />)

    expect(screen.getByText('Selesai')).toBeTruthy()
  })

  it('formats date correctly using id-ID locale', () => {
    render(<DaftarLaporanDashboard reports={[STORY_REPORT]} isLoading={false} />)

    // 2024-01-15 → "15 Januari 2024" in id-ID locale
    const dateCell = screen.getByText(/Januari 2024/)
    expect(dateCell).toBeTruthy()
  })

  it('renders multiple reports as separate rows', () => {
    render(
      <DaftarLaporanDashboard
        reports={[STORY_REPORT, MESSAGE_REPORT, RESOLVED_REPORT]}
        isLoading={false}
      />
    )

    // Two story reports + one message report
    const ceritaItems = screen.getAllByText('Cerita')
    expect(ceritaItems).toHaveLength(2)
    expect(screen.getByText('Pesan')).toBeTruthy()
    expect(screen.getByText('Menunggu')).toBeTruthy()
    expect(screen.getByText('Diproses')).toBeTruthy()
    expect(screen.getByText('Selesai')).toBeTruthy()
  })

  it('does not show empty state when reports are present', () => {
    render(<DaftarLaporanDashboard reports={[STORY_REPORT]} isLoading={false} />)

    expect(screen.queryByText('Kamu belum membuat laporan.')).toBeNull()
  })
})
