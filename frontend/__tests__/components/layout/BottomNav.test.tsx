/**
 * Tests for components/layout/BottomNav.tsx
 * Requirements: 3.2, 3.3, 3.4
 */

import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import BottomNav from '@/components/layout/BottomNav'
import type { Me } from '@/types/api'

// Mock next/navigation
vi.mock('next/navigation', () => ({
  usePathname: vi.fn(() => '/'),
}))

// Mock next/link
vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode; [key: string]: unknown }) => (
    <a href={href} {...props}>{children}</a>
  ),
}))

import { usePathname } from 'next/navigation'

const mockUsePathname = vi.mocked(usePathname)

function makeMe(role: 'user' | 'admin'): Me {
  return {
    id: '1',
    email: 'test@test.com',
    display_name: 'Test',
    bio: '',
    avatar_url: null,
    role,
  }
}

describe('BottomNav', () => {
  it('renders Beranda link (Req 3.2)', () => {
    render(<BottomNav me={makeMe('user')} />)
    expect(screen.getByRole('link', { name: /Beranda/i })).toBeInTheDocument()
  })

  it('renders Notifikasi link (Req 3.2)', () => {
    render(<BottomNav me={makeMe('user')} />)
    expect(screen.getByRole('link', { name: /Notifikasi/i })).toBeInTheDocument()
  })

  it('renders Dashboard link (Req 3.2)', () => {
    render(<BottomNav me={makeMe('user')} />)
    expect(screen.getByRole('link', { name: /Dashboard/i })).toBeInTheDocument()
  })

  it('shows Unggah for role=user (Req 3.3)', () => {
    render(<BottomNav me={makeMe('user')} />)
    expect(screen.getByRole('link', { name: /Unggah/i })).toBeInTheDocument()
  })

  it('hides Unggah for role=admin (Req 3.4)', () => {
    render(<BottomNav me={makeMe('admin')} />)
    expect(screen.queryByRole('link', { name: /Unggah/i })).not.toBeInTheDocument()
  })

  it('hides Unggah when me is null (unauthenticated)', () => {
    render(<BottomNav me={null} />)
    expect(screen.queryByRole('link', { name: /Unggah/i })).not.toBeInTheDocument()
  })

  it('marks active item with aria-current="page" (Req 3.2)', () => {
    mockUsePathname.mockReturnValue('/')
    render(<BottomNav me={makeMe('user')} />)
    const beranda = screen.getByRole('link', { name: /Beranda/i })
    expect(beranda).toHaveAttribute('aria-current', 'page')
  })

  it('does not mark inactive item as current (Req 3.2)', () => {
    mockUsePathname.mockReturnValue('/')
    render(<BottomNav me={makeMe('user')} />)
    const dashboard = screen.getByRole('link', { name: /Dashboard/i })
    expect(dashboard).not.toHaveAttribute('aria-current', 'page')
  })

  it('marks /dashboard as active when pathname starts with /dashboard', () => {
    mockUsePathname.mockReturnValue('/dashboard')
    render(<BottomNav me={makeMe('user')} />)
    const dashboard = screen.getByRole('link', { name: /Dashboard/i })
    expect(dashboard).toHaveAttribute('aria-current', 'page')
  })

  it('renders nav landmark with label (Req 3.2)', () => {
    render(<BottomNav me={makeMe('user')} />)
    expect(screen.getByRole('navigation', { name: /Navigasi bawah/i })).toBeInTheDocument()
  })

  it('shows 4 items for role=user (Beranda, Unggah, Notifikasi, Dashboard) (Req 3.2)', () => {
    render(<BottomNav me={makeMe('user')} />)
    expect(screen.getAllByRole('link')).toHaveLength(4)
  })

  it('shows 3 items for role=admin (Beranda, Notifikasi, Dashboard) (Req 3.4)', () => {
    render(<BottomNav me={makeMe('admin')} />)
    expect(screen.getAllByRole('link')).toHaveLength(3)
  })
})
