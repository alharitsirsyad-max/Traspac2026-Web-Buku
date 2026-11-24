/**
 * Tests for components/layout/AdminSidebar.tsx
 * Requirements: 16.1
 */

import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import AdminSidebar from '@/components/layout/AdminSidebar'

// Mock next/navigation
vi.mock('next/navigation', () => ({
  usePathname: vi.fn(() => '/admin'),
}))

// Mock next/link
vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string
    children: React.ReactNode
    [key: string]: unknown
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}))

import { usePathname } from 'next/navigation'

const mockUsePathname = vi.mocked(usePathname)

describe('AdminSidebar', () => {
  describe('renders all three nav items (Req 16.1)', () => {
    it('renders Ringkasan', () => {
      mockUsePathname.mockReturnValue('/admin')
      render(<AdminSidebar />)
      // Use {hidden: true} to find desktop sidebar links (display:none in jsdom)
      expect(screen.getAllByRole('link', { name: /Ringkasan/i, hidden: true }).length).toBeGreaterThan(0)
    })

    it('renders Pengguna', () => {
      mockUsePathname.mockReturnValue('/admin')
      render(<AdminSidebar />)
      expect(screen.getAllByRole('link', { name: /Pengguna/i, hidden: true }).length).toBeGreaterThan(0)
    })

    it('renders Laporan', () => {
      mockUsePathname.mockReturnValue('/admin')
      render(<AdminSidebar />)
      expect(screen.getAllByRole('link', { name: /Laporan/i, hidden: true }).length).toBeGreaterThan(0)
    })
  })

  describe('correct hrefs (Req 16.1)', () => {
    it('Ringkasan links to /admin', () => {
      mockUsePathname.mockReturnValue('/admin')
      render(<AdminSidebar />)
      const links = screen.getAllByRole('link', { name: /Ringkasan/i, hidden: true })
      expect(links[0]).toHaveAttribute('href', '/admin')
    })

    it('Pengguna links to /admin/pengguna', () => {
      mockUsePathname.mockReturnValue('/admin')
      render(<AdminSidebar />)
      const links = screen.getAllByRole('link', { name: /Pengguna/i, hidden: true })
      expect(links[0]).toHaveAttribute('href', '/admin/pengguna')
    })

    it('Laporan links to /admin/laporan', () => {
      mockUsePathname.mockReturnValue('/admin')
      render(<AdminSidebar />)
      const links = screen.getAllByRole('link', { name: /Laporan/i, hidden: true })
      expect(links[0]).toHaveAttribute('href', '/admin/laporan')
    })
  })

  describe('active state — aria-current (Req 16.1)', () => {
    it('marks Ringkasan active on /admin', () => {
      mockUsePathname.mockReturnValue('/admin')
      render(<AdminSidebar />)
      // Check the mobile tab (always visible), not the hidden desktop link
      const tabs = screen.getAllByRole('tab', { name: /Ringkasan/i })
      const activeLinkExists = tabs.some((l) => l.getAttribute('aria-current') === 'page')
      expect(activeLinkExists).toBe(true)
    })

    it('does NOT mark Ringkasan active on /admin/pengguna', () => {
      mockUsePathname.mockReturnValue('/admin/pengguna')
      render(<AdminSidebar />)
      const links = screen.getAllByRole('link', { name: /Ringkasan/i, hidden: true })
      links.forEach((l) => {
        expect(l).not.toHaveAttribute('aria-current', 'page')
      })
    })

    it('marks Pengguna active on /admin/pengguna', () => {
      mockUsePathname.mockReturnValue('/admin/pengguna')
      render(<AdminSidebar />)
      const tabs = screen.getAllByRole('tab', { name: /Pengguna/i })
      const activeLinkExists = tabs.some((l) => l.getAttribute('aria-current') === 'page')
      expect(activeLinkExists).toBe(true)
    })

    it('marks Pengguna active on /admin/pengguna/123 (sub-route)', () => {
      mockUsePathname.mockReturnValue('/admin/pengguna/123')
      render(<AdminSidebar />)
      const tabs = screen.getAllByRole('tab', { name: /Pengguna/i })
      const activeLinkExists = tabs.some((l) => l.getAttribute('aria-current') === 'page')
      expect(activeLinkExists).toBe(true)
    })

    it('marks Laporan active on /admin/laporan', () => {
      mockUsePathname.mockReturnValue('/admin/laporan')
      render(<AdminSidebar />)
      const tabs = screen.getAllByRole('tab', { name: /Laporan/i })
      const activeLinkExists = tabs.some((l) => l.getAttribute('aria-current') === 'page')
      expect(activeLinkExists).toBe(true)
    })

    it('marks Laporan active on /admin/laporan/456 (sub-route)', () => {
      mockUsePathname.mockReturnValue('/admin/laporan/456')
      render(<AdminSidebar />)
      const tabs = screen.getAllByRole('tab', { name: /Laporan/i })
      const activeLinkExists = tabs.some((l) => l.getAttribute('aria-current') === 'page')
      expect(activeLinkExists).toBe(true)
    })
  })

  describe('mobile tabs — role="tab" and aria-selected (Req 16.1)', () => {
    it('tab buttons have role="tab"', () => {
      mockUsePathname.mockReturnValue('/admin')
      render(<AdminSidebar />)
      const tabs = screen.getAllByRole('tab')
      expect(tabs.length).toBe(3)
    })

    it('active tab has aria-selected="true"', () => {
      mockUsePathname.mockReturnValue('/admin')
      render(<AdminSidebar />)
      const ringkasanTab = screen
        .getAllByRole('tab')
        .find((el) => el.textContent?.includes('Ringkasan'))
      expect(ringkasanTab).toHaveAttribute('aria-selected', 'true')
    })

    it('inactive tabs have aria-selected="false"', () => {
      mockUsePathname.mockReturnValue('/admin')
      render(<AdminSidebar />)
      const inactiveTabs = screen
        .getAllByRole('tab')
        .filter((el) => !el.textContent?.includes('Ringkasan'))
      inactiveTabs.forEach((tab) => {
        expect(tab).toHaveAttribute('aria-selected', 'false')
      })
    })
  })

  describe('nav landmark (Req 16.1)', () => {
    it('renders a nav element with accessible label', () => {
      mockUsePathname.mockReturnValue('/admin')
      render(<AdminSidebar />)
      expect(screen.getByRole('navigation', { name: /Navigasi admin/i })).toBeInTheDocument()
    })
  })
})
