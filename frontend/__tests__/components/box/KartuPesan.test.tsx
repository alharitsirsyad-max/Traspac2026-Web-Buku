/**
 * Tests for components/box/KartuPesan.tsx
 * Requirements: 11.1–11.7
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import KartuPesan from '@/components/box/KartuPesan'
import type { Message } from '@/types/api'

function makeMessage(overrides: Partial<Message> = {}): Message {
  return {
    id: 'msg-1',
    story_id: 'story-1',
    user_id: 'user-1',
    parent_id: null,
    body: 'Ini pesan bagus',
    is_anonymous: false,
    is_author_reply: false,
    user: { display_name: 'Pembaca Satu', avatar_url: null },
    status: 'active',
    created_at: '2024-01-01T00:00:00Z',
    ...overrides,
  }
}

describe('KartuPesan — active message', () => {
  it('renders message body', () => {
    render(<KartuPesan message={makeMessage()} />)
    expect(screen.getByText('Ini pesan bagus')).toBeInTheDocument()
  })

  it('renders display name when not anonymous', () => {
    render(<KartuPesan message={makeMessage()} />)
    expect(screen.getByText('Pembaca Satu')).toBeInTheDocument()
  })

  it('renders "Anonim" for anonymous messages', () => {
    const msg = makeMessage({ is_anonymous: true, user_id: null })
    render(<KartuPesan message={msg} />)
    expect(screen.getByText('Anonim')).toBeInTheDocument()
  })

  it('renders "Penulis" label when is_author_reply is true', () => {
    const msg = makeMessage({ is_author_reply: true })
    render(<KartuPesan message={msg} />)
    expect(screen.getByText('Penulis')).toBeInTheDocument()
  })

  it('does NOT render "Penulis" label when is_author_reply is false', () => {
    render(<KartuPesan message={makeMessage()} />)
    expect(screen.queryByText('Penulis')).not.toBeInTheDocument()
  })
})

describe('KartuPesan — removed message', () => {
  it('shows "Pesan ini dihapus oleh moderator" for removed messages', () => {
    const msg = makeMessage({ status: 'removed' })
    render(<KartuPesan message={msg} />)
    expect(screen.getByText('Pesan ini dihapus oleh moderator')).toBeInTheDocument()
  })

  it('does NOT show original body for removed messages', () => {
    const msg = makeMessage({ status: 'removed', body: 'Konten asli' })
    render(<KartuPesan message={msg} />)
    expect(screen.queryByText('Konten asli')).not.toBeInTheDocument()
  })

  it('does NOT show display name for removed messages', () => {
    const msg = makeMessage({ status: 'removed' })
    render(<KartuPesan message={msg} />)
    expect(screen.queryByText('Pembaca Satu')).not.toBeInTheDocument()
  })
})

describe('KartuPesan — reply/report buttons', () => {
  it('shows Balas button when onReply is provided and message is not own', () => {
    const onReply = vi.fn()
    render(
      <KartuPesan
        message={makeMessage({ user_id: 'user-other' })}
        currentUserId="user-me"
        onReply={onReply}
      />
    )
    expect(screen.getByRole('button', { name: /balas/i })).toBeInTheDocument()
  })

  it('hides Balas button on own messages', () => {
    const onReply = vi.fn()
    render(
      <KartuPesan
        message={makeMessage({ user_id: 'user-me' })}
        currentUserId="user-me"
        onReply={onReply}
      />
    )
    expect(screen.queryByRole('button', { name: /balas/i })).not.toBeInTheDocument()
  })

  it('calls onReply with message id when Balas is clicked', async () => {
    const onReply = vi.fn()
    render(
      <KartuPesan
        message={makeMessage({ id: 'msg-99', user_id: 'user-other' })}
        currentUserId="user-me"
        onReply={onReply}
      />
    )
    await userEvent.click(screen.getByRole('button', { name: /balas/i }))
    expect(onReply).toHaveBeenCalledWith('msg-99')
  })

  it('shows Laporkan button for other users\' messages', () => {
    const onLaporkan = vi.fn()
    render(
      <KartuPesan
        message={makeMessage({ user_id: 'user-other' })}
        currentUserId="user-me"
        onLaporkan={onLaporkan}
      />
    )
    expect(screen.getByRole('button', { name: /laporkan/i })).toBeInTheDocument()
  })

  it('hides Laporkan button on own messages', () => {
    const onLaporkan = vi.fn()
    render(
      <KartuPesan
        message={makeMessage({ user_id: 'user-me' })}
        currentUserId="user-me"
        onLaporkan={onLaporkan}
      />
    )
    expect(screen.queryByRole('button', { name: /laporkan/i })).not.toBeInTheDocument()
  })

  it('hides action buttons on removed messages', () => {
    const onReply = vi.fn()
    render(
      <KartuPesan
        message={makeMessage({ status: 'removed', user_id: 'user-other' })}
        currentUserId="user-me"
        onReply={onReply}
      />
    )
    expect(screen.queryByRole('button', { name: /balas/i })).not.toBeInTheDocument()
  })
})

describe('KartuPesan — reply indentation', () => {
  it('renders without reply styling by default', () => {
    const { container } = render(<KartuPesan message={makeMessage()} />)
    const article = container.querySelector('article')
    expect(article?.style.marginLeft).toBe('')
  })

  it('renders with 24px marginLeft when isReply=true', () => {
    const { container } = render(<KartuPesan message={makeMessage()} isReply />)
    const article = container.querySelector('article')
    expect(article?.style.marginLeft).toBe('24px')
  })
})
