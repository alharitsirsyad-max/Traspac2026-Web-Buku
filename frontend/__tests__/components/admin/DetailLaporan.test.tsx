/**
 * Tests for components/admin/DetailLaporan.tsx
 * Requirements: 16.13–16.16
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import type { AdminReport } from '@/types/api'

// ── Mocks ──────────────────────────────────────────────────────────────────────

vi.mock('@/components/ui/Skeleton', () => ({
  default: () => <div data-testid="skeleton" />,
}))

vi.mock('@/components/ui/Modal', () => ({
  default: ({
    isOpen,
    children,
    title,
  }: {
    isOpen: boolean
    children: React.ReactNode
    title: string
  }) =>
    isOpen ? (
      <div role="dialog" aria-label={title}>
        {children}
      </div>
    ) : null,
}))

vi.mock('@/components/ui/Avatar', () => ({
  default: ({ name }: { name: string }) => <div data-testid="avatar">{name}</div>,
}))

vi.mock('@/components/ui/Badge', () => ({
  default: ({ value }: { value: string }) => <span data-testid="badge">{value}</span>,
}))

vi.mock('@/components/ui/ToastProvider', () => ({
  useToast: () => ({ showToast: vi.fn() }),
}))

// ── Fixtures ───────────────────────────────────────────────────────────────────

function makeReport(overrides: Partial<AdminReport> = {}): AdminReport {
  return {
    id: 'report-1',
    reporter_id: 'user-1',
    target_type: 'story',
    target_id: 'story-1',
    reasons: ['spam'],
    note: null,
    status: 'pending',
    created_at: '2024-03-01T00:00:00Z',
    updated_at: '2024-03-01T00:00:00Z',
    reporter: { display_name: 'Alice' },
    target_story: {
      id: 'story-1',
      public_id: 'pub-1',
      title: 'Cerita Test',
      is_anonymous: false,
      author_id: 'user-2',
      author: { display_name: 'Bob' },
      age_rating: { id: 1, label: 'Semua Umur' },
      genres: [],
      stats: {
        view_count: 0,
        rating_sum: 0,
        rating_count: 0,
        message_count: 0,
        avg_rating: null,
      },
      status: 'active',
      created_at: '2024-01-01T00:00:00Z',
    },
    target_message: null,
    target_author: { display_name: 'Bob', email: 'bob@example.com', id: 'user-2' },
    status_history: [],
    ...overrides,
  }
}

// ── Import after mocks ─────────────────────────────────────────────────────────

import { DetailLaporan, DetailLaporanSkeleton } from '@/components/admin/DetailLaporan'

const noopAsync = () => Promise.resolve()

// ── Skeleton ──────────────────────────────────────────────────────────────────

describe('DetailLaporanSkeleton', () => {
  it('renders skeleton placeholders', () => {
    render(<DetailLaporanSkeleton />)
    expect(screen.getAllByTestId('skeleton').length).toBeGreaterThan(0)
  })
})

// ── Admin-only identity ───────────────────────────────────────────────────────

describe('DetailLaporan — admin-only identity', () => {
  it('shows "Hanya admin yang melihat ini" marker', () => {
    render(
      <DetailLaporan
        report={makeReport()}
        onUpdateReportStatus={noopAsync}
        onUpdateStoryStatus={noopAsync}
        onUpdateMessageStatus={noopAsync}
        onBlockUser={vi.fn()}
      />
    )
    expect(screen.getByText(/Hanya admin yang melihat ini/i)).toBeInTheDocument()
  })

  it('displays target author email', () => {
    render(
      <DetailLaporan
        report={makeReport()}
        onUpdateReportStatus={noopAsync}
        onUpdateStoryStatus={noopAsync}
        onUpdateMessageStatus={noopAsync}
        onBlockUser={vi.fn()}
      />
    )
    expect(screen.getByText('bob@example.com')).toBeInTheDocument()
  })

  it('displays target author display name', () => {
    render(
      <DetailLaporan
        report={makeReport()}
        onUpdateReportStatus={noopAsync}
        onUpdateStoryStatus={noopAsync}
        onUpdateMessageStatus={noopAsync}
        onBlockUser={vi.fn()}
      />
    )
    // Bob appears in multiple places — just verify at least one
    expect(screen.getAllByText('Bob').length).toBeGreaterThan(0)
  })
})

// ── Target content ────────────────────────────────────────────────────────────

describe('DetailLaporan — target content', () => {
  it('shows story title for story target', () => {
    render(
      <DetailLaporan
        report={makeReport()}
        onUpdateReportStatus={noopAsync}
        onUpdateStoryStatus={noopAsync}
        onUpdateMessageStatus={noopAsync}
        onBlockUser={vi.fn()}
      />
    )
    expect(screen.getByText('Cerita Test')).toBeInTheDocument()
  })

  it('shows message body for message target', () => {
    const report = makeReport({
      target_type: 'message',
      target_story: null,
      target_message: {
        id: 'msg-1',
        story_id: 'story-1',
        user_id: 'user-2',
        parent_id: null,
        body: 'Isi pesan yang dilaporkan',
        is_anonymous: false,
        is_author_reply: false,
        user: { display_name: 'Bob' },
        status: 'active',
        created_at: '2024-03-01T00:00:00Z',
      },
    })
    render(
      <DetailLaporan
        report={report}
        onUpdateReportStatus={noopAsync}
        onUpdateStoryStatus={noopAsync}
        onUpdateMessageStatus={noopAsync}
        onBlockUser={vi.fn()}
      />
    )
    expect(screen.getByText('Isi pesan yang dilaporkan')).toBeInTheDocument()
  })

  it('shows fallback text when target content is unavailable', () => {
    const report = makeReport({ target_story: null, target_message: null })
    render(
      <DetailLaporan
        report={report}
        onUpdateReportStatus={noopAsync}
        onUpdateStoryStatus={noopAsync}
        onUpdateMessageStatus={noopAsync}
        onBlockUser={vi.fn()}
      />
    )
    expect(screen.getByText(/Konten sudah tidak tersedia/i)).toBeInTheDocument()
  })
})

// ── Reasons ───────────────────────────────────────────────────────────────────

describe('DetailLaporan — reasons', () => {
  it('renders reason chip labels', () => {
    render(
      <DetailLaporan
        report={makeReport({ reasons: ['spam', 'harassment'] })}
        onUpdateReportStatus={noopAsync}
        onUpdateStoryStatus={noopAsync}
        onUpdateMessageStatus={noopAsync}
        onBlockUser={vi.fn()}
      />
    )
    expect(screen.getByText('Spam atau iklan')).toBeInTheDocument()
    expect(screen.getByText('Pelecehan atau bullying')).toBeInTheDocument()
  })

  it('shows reporter note when present', () => {
    render(
      <DetailLaporan
        report={makeReport({ note: 'Ini catatannya' })}
        onUpdateReportStatus={noopAsync}
        onUpdateStoryStatus={noopAsync}
        onUpdateMessageStatus={noopAsync}
        onBlockUser={vi.fn()}
      />
    )
    expect(screen.getByText('Ini catatannya')).toBeInTheDocument()
  })

  it('does not render note section when note is null', () => {
    render(
      <DetailLaporan
        report={makeReport({ note: null })}
        onUpdateReportStatus={noopAsync}
        onUpdateStoryStatus={noopAsync}
        onUpdateMessageStatus={noopAsync}
        onBlockUser={vi.fn()}
      />
    )
    expect(screen.queryByText('Catatan pelapor')).not.toBeInTheDocument()
  })
})

// ── Status history ────────────────────────────────────────────────────────────

describe('DetailLaporan — status history', () => {
  it('shows "Status tidak bisa dikembalikan ke Menunggu" text', () => {
    render(
      <DetailLaporan
        report={makeReport()}
        onUpdateReportStatus={noopAsync}
        onUpdateStoryStatus={noopAsync}
        onUpdateMessageStatus={noopAsync}
        onBlockUser={vi.fn()}
      />
    )
    expect(screen.getByText(/Status tidak bisa dikembalikan ke Menunggu/i)).toBeInTheDocument()
  })

  it('renders status transitions from history', () => {
    const report = makeReport({
      status: 'processing',
      status_history: [
        { from_status: 'pending', to_status: 'processing', changed_at: '2024-03-02T00:00:00Z' },
      ],
    })
    render(
      <DetailLaporan
        report={report}
        onUpdateReportStatus={noopAsync}
        onUpdateStoryStatus={noopAsync}
        onUpdateMessageStatus={noopAsync}
        onBlockUser={vi.fn()}
      />
    )
    // Both statuses should appear in the history section
    expect(screen.getAllByText('Menunggu').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Diproses').length).toBeGreaterThan(0)
  })
})

// ── Status actions (forward-only) ─────────────────────────────────────────────

describe('DetailLaporan — status actions (forward-only)', () => {
  it('shows "Proses laporan" button for pending reports', () => {
    render(
      <DetailLaporan
        report={makeReport({ status: 'pending' })}
        onUpdateReportStatus={noopAsync}
        onUpdateStoryStatus={noopAsync}
        onUpdateMessageStatus={noopAsync}
        onBlockUser={vi.fn()}
      />
    )
    expect(screen.getByRole('button', { name: /Proses laporan/i })).toBeInTheDocument()
  })

  it('does NOT show "Tandai selesai" for pending reports', () => {
    render(
      <DetailLaporan
        report={makeReport({ status: 'pending' })}
        onUpdateReportStatus={noopAsync}
        onUpdateStoryStatus={noopAsync}
        onUpdateMessageStatus={noopAsync}
        onBlockUser={vi.fn()}
      />
    )
    expect(screen.queryByRole('button', { name: /Tandai selesai/i })).not.toBeInTheDocument()
  })

  it('shows "Tandai selesai" button for processing reports', () => {
    render(
      <DetailLaporan
        report={makeReport({ status: 'processing' })}
        onUpdateReportStatus={noopAsync}
        onUpdateStoryStatus={noopAsync}
        onUpdateMessageStatus={noopAsync}
        onBlockUser={vi.fn()}
      />
    )
    expect(screen.getByRole('button', { name: /Tandai selesai/i })).toBeInTheDocument()
  })

  it('does NOT show "Proses laporan" for processing reports', () => {
    render(
      <DetailLaporan
        report={makeReport({ status: 'processing' })}
        onUpdateReportStatus={noopAsync}
        onUpdateStoryStatus={noopAsync}
        onUpdateMessageStatus={noopAsync}
        onBlockUser={vi.fn()}
      />
    )
    expect(screen.queryByRole('button', { name: /Proses laporan/i })).not.toBeInTheDocument()
  })

  it('shows "Laporan ini sudah selesai" message for resolved reports', () => {
    render(
      <DetailLaporan
        report={makeReport({ status: 'resolved' })}
        onUpdateReportStatus={noopAsync}
        onUpdateStoryStatus={noopAsync}
        onUpdateMessageStatus={noopAsync}
        onBlockUser={vi.fn()}
      />
    )
    expect(screen.getByText(/Laporan ini sudah selesai/i)).toBeInTheDocument()
  })

  it('opens confirmation dialog when "Proses laporan" is clicked', () => {
    render(
      <DetailLaporan
        report={makeReport({ status: 'pending' })}
        onUpdateReportStatus={noopAsync}
        onUpdateStoryStatus={noopAsync}
        onUpdateMessageStatus={noopAsync}
        onBlockUser={vi.fn()}
      />
    )
    fireEvent.click(screen.getByRole('button', { name: /Proses laporan/i }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByText(/Ubah status laporan menjadi/i)).toBeInTheDocument()
  })

  it('calls onUpdateReportStatus with correct status after confirm', async () => {
    const onUpdate = vi.fn().mockResolvedValue(undefined)
    render(
      <DetailLaporan
        report={makeReport({ status: 'pending' })}
        onUpdateReportStatus={onUpdate}
        onUpdateStoryStatus={noopAsync}
        onUpdateMessageStatus={noopAsync}
        onBlockUser={vi.fn()}
      />
    )
    fireEvent.click(screen.getByRole('button', { name: /Proses laporan/i }))
    fireEvent.click(screen.getByRole('button', { name: /Ya, ubah status/i }))
    await waitFor(() => expect(onUpdate).toHaveBeenCalledWith('processing'))
  })

  it('closes dialog when "Batal" is clicked', () => {
    render(
      <DetailLaporan
        report={makeReport({ status: 'pending' })}
        onUpdateReportStatus={noopAsync}
        onUpdateStoryStatus={noopAsync}
        onUpdateMessageStatus={noopAsync}
        onBlockUser={vi.fn()}
      />
    )
    fireEvent.click(screen.getByRole('button', { name: /Proses laporan/i }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /^Batal$/i }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})

// ── Follow-up actions ─────────────────────────────────────────────────────────

describe('DetailLaporan — follow-up actions', () => {
  it('shows story status buttons for active story targets', () => {
    render(
      <DetailLaporan
        report={makeReport({ status: 'processing' })}
        onUpdateReportStatus={noopAsync}
        onUpdateStoryStatus={noopAsync}
        onUpdateMessageStatus={noopAsync}
        onBlockUser={vi.fn()}
      />
    )
    expect(screen.getByRole('button', { name: /Sembunyikan cerita/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Hapus cerita/i })).toBeInTheDocument()
  })

  it('does not show story status buttons when story is already removed', () => {
    const report = makeReport({
      target_story: {
        id: 'story-1',
        public_id: 'pub-1',
        title: 'Cerita Test',
        is_anonymous: false,
        author_id: 'user-2',
        author: { display_name: 'Bob' },
        age_rating: { id: 1, label: 'Semua Umur' },
        genres: [],
        stats: {
          view_count: 0,
          rating_sum: 0,
          rating_count: 0,
          message_count: 0,
          avg_rating: null,
        },
        status: 'removed',
        created_at: '2024-01-01T00:00:00Z',
      },
    })
    render(
      <DetailLaporan
        report={report}
        onUpdateReportStatus={noopAsync}
        onUpdateStoryStatus={noopAsync}
        onUpdateMessageStatus={noopAsync}
        onBlockUser={vi.fn()}
      />
    )
    expect(screen.queryByRole('button', { name: /Hapus cerita/i })).not.toBeInTheDocument()
  })

  it('calls onUpdateStoryStatus when "Hapus cerita" is clicked', async () => {
    const onUpdateStory = vi.fn().mockResolvedValue(undefined)
    render(
      <DetailLaporan
        report={makeReport()}
        onUpdateReportStatus={noopAsync}
        onUpdateStoryStatus={onUpdateStory}
        onUpdateMessageStatus={noopAsync}
        onBlockUser={vi.fn()}
      />
    )
    fireEvent.click(screen.getByRole('button', { name: /Hapus cerita/i }))
    await waitFor(() =>
      expect(onUpdateStory).toHaveBeenCalledWith('story-1', 'removed')
    )
  })

  it('calls onUpdateMessageStatus when "Hapus pesan" is clicked', async () => {
    const onUpdateMessage = vi.fn().mockResolvedValue(undefined)
    const report = makeReport({
      target_type: 'message',
      target_story: null,
      target_message: {
        id: 'msg-1',
        story_id: 'story-1',
        user_id: 'user-2',
        parent_id: null,
        body: 'Isi pesan',
        is_anonymous: false,
        is_author_reply: false,
        user: { display_name: 'Bob' },
        status: 'active',
        created_at: '2024-03-01T00:00:00Z',
      },
    })
    render(
      <DetailLaporan
        report={report}
        onUpdateReportStatus={noopAsync}
        onUpdateStoryStatus={noopAsync}
        onUpdateMessageStatus={onUpdateMessage}
        onBlockUser={vi.fn()}
      />
    )
    fireEvent.click(screen.getByRole('button', { name: /Hapus pesan/i }))
    await waitFor(() =>
      expect(onUpdateMessage).toHaveBeenCalledWith('msg-1', 'removed')
    )
  })

  it('calls onBlockUser when "Blokir pengguna ini" is clicked', () => {
    const onBlock = vi.fn()
    render(
      <DetailLaporan
        report={makeReport()}
        onUpdateReportStatus={noopAsync}
        onUpdateStoryStatus={noopAsync}
        onUpdateMessageStatus={noopAsync}
        onBlockUser={onBlock}
      />
    )
    fireEvent.click(screen.getByRole('button', { name: /Blokir pengguna ini/i }))
    expect(onBlock).toHaveBeenCalledWith('user-2', 'Bob')
  })
})
