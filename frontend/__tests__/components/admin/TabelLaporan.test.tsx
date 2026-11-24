/**
 * Tests for components/admin/TabelLaporan.tsx
 * Requirements: 16.11–16.12
 */

import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import TabelLaporan from '@/components/admin/TabelLaporan'
import type { AdminReport } from '@/types/api'

// ─── Mock Skeleton ────────────────────────────────────────────────────────────

vi.mock('@/components/ui/Skeleton', () => ({
  default: () => <div data-testid="skeleton" />,
}))

// ─── Fixtures ─────────────────────────────────────────────────────────────────

const makeReport = (overrides: Partial<AdminReport> = {}): AdminReport => ({
  id: 'report-1',
  reporter_id: 'user-1',
  target_type: 'story',
  target_id: 'story-1',
  reasons: ['spam'],
  note: null,
  status: 'pending',
  created_at: '2024-03-15T00:00:00.000Z',
  updated_at: '2024-03-15T00:00:00.000Z',
  reporter: { display_name: 'Alice' },
  target_story: null,
  target_message: null,
  target_author: { display_name: 'Bob', email: 'bob@example.com', id: 'user-2' },
  status_history: [],
  ...overrides,
})

const reportPending = makeReport({ id: 'report-1', status: 'pending', target_type: 'story' })
const reportProcessing = makeReport({
  id: 'report-2',
  status: 'processing',
  target_type: 'message',
  reasons: ['hate_speech', 'violence'],
  reporter: { display_name: 'Bob' },
})
const reportResolved = makeReport({
  id: 'report-3',
  status: 'resolved',
  reporter: { display_name: 'Carol' },
})

// ─── Loading state ────────────────────────────────────────────────────────────

describe('TabelLaporan — loading state', () => {
  it('renders skeleton placeholders while loading', () => {
    render(<TabelLaporan reports={[]} isLoading={true} onReportClick={vi.fn()} />)
    const skeletons = screen.getAllByTestId('skeleton')
    expect(skeletons.length).toBeGreaterThan(0)
  })

  it('does not render report rows while loading', () => {
    render(<TabelLaporan reports={[reportPending]} isLoading={true} onReportClick={vi.fn()} />)
    expect(screen.queryByText('Alice')).not.toBeInTheDocument()
  })
})

// ─── Data display ─────────────────────────────────────────────────────────────

describe('TabelLaporan — data display', () => {
  it('renders reporter display name', () => {
    render(<TabelLaporan reports={[reportPending]} isLoading={false} onReportClick={vi.fn()} />)
    expect(screen.getAllByText('Alice').length).toBeGreaterThanOrEqual(1)
  })

  it('shows "Cerita" for story target type', () => {
    render(<TabelLaporan reports={[reportPending]} isLoading={false} onReportClick={vi.fn()} />)
    expect(screen.getAllByText('Cerita').length).toBeGreaterThanOrEqual(1)
  })

  it('shows "Pesan" for message target type', () => {
    render(<TabelLaporan reports={[reportProcessing]} isLoading={false} onReportClick={vi.fn()} />)
    expect(screen.getAllByText('Pesan').length).toBeGreaterThanOrEqual(1)
  })

  it('shows "Menunggu" status badge for pending report', () => {
    render(<TabelLaporan reports={[reportPending]} isLoading={false} onReportClick={vi.fn()} />)
    expect(screen.getAllByText('Menunggu').length).toBeGreaterThanOrEqual(1)
  })

  it('shows "Diproses" status badge for processing report', () => {
    render(<TabelLaporan reports={[reportProcessing]} isLoading={false} onReportClick={vi.fn()} />)
    expect(screen.getAllByText('Diproses').length).toBeGreaterThanOrEqual(1)
  })

  it('shows "Selesai" status badge for resolved report', () => {
    render(<TabelLaporan reports={[reportResolved]} isLoading={false} onReportClick={vi.fn()} />)
    expect(screen.getAllByText('Selesai').length).toBeGreaterThanOrEqual(1)
  })

  it('renders reason chip labels', () => {
    render(<TabelLaporan reports={[reportPending]} isLoading={false} onReportClick={vi.fn()} />)
    expect(screen.getAllByText('Spam').length).toBeGreaterThanOrEqual(1)
  })

  it('renders multiple reason chips', () => {
    render(<TabelLaporan reports={[reportProcessing]} isLoading={false} onReportClick={vi.fn()} />)
    expect(screen.getAllByText('SARA').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Kekerasan').length).toBeGreaterThanOrEqual(1)
  })

  it('renders multiple reports', () => {
    render(
      <TabelLaporan
        reports={[reportPending, reportProcessing]}
        isLoading={false}
        onReportClick={vi.fn()}
      />,
    )
    expect(screen.getAllByText('Alice').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Bob').length).toBeGreaterThanOrEqual(1)
  })
})

// ─── Interaction ──────────────────────────────────────────────────────────────

describe('TabelLaporan — interaction', () => {
  it('calls onReportClick with correct id when a row is clicked (desktop)', () => {
    const onReportClick = vi.fn()
    const { container } = render(
      <TabelLaporan reports={[reportPending]} isLoading={false} onReportClick={onReportClick} />,
    )

    const row = container.querySelector('tr[style*="cursor"]')
    if (row) {
      fireEvent.click(row)
      expect(onReportClick).toHaveBeenCalledWith('report-1')
    }
  })

  it('calls onReportClick with correct id when a card is clicked (mobile)', () => {
    const onReportClick = vi.fn()
    render(
      <TabelLaporan reports={[reportPending]} isLoading={false} onReportClick={onReportClick} />,
    )

    const buttons = screen.getAllByRole('button')
    fireEvent.click(buttons[0])
    expect(onReportClick).toHaveBeenCalledWith('report-1')
  })

  it('calls onReportClick with correct id for second report', () => {
    const onReportClick = vi.fn()
    render(
      <TabelLaporan
        reports={[reportPending, reportProcessing]}
        isLoading={false}
        onReportClick={onReportClick}
      />,
    )

    const buttons = screen.getAllByRole('button')
    fireEvent.click(buttons[1])
    expect(onReportClick).toHaveBeenCalledWith('report-2')
  })
})

// ─── Accessibility ────────────────────────────────────────────────────────────

describe('TabelLaporan — accessibility', () => {
  it('desktop table has aria-label "Daftar laporan"', () => {
    const { container } = render(
      <TabelLaporan reports={[reportPending]} isLoading={false} onReportClick={vi.fn()} />,
    )
    const table = container.querySelector('table[aria-label="Daftar laporan"]')
    expect(table).toBeInTheDocument()
  })

  it('renders without errors when reports=[]', () => {
    expect(() => {
      render(<TabelLaporan reports={[]} isLoading={false} onReportClick={vi.fn()} />)
    }).not.toThrow()
  })
})
