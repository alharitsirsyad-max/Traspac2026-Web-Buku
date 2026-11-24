'use client'

/**
 * components/layout/AdminSidebar.tsx
 *
 * Admin navigation — sidebar on desktop, top tabs on mobile.
 * Requirements: 16.1
 *
 * Items:
 *   - Ringkasan  → /admin
 *   - Pengguna   → /admin/pengguna
 *   - Laporan    → /admin/laporan
 *
 * Desktop (≥768px): vertical sidebar, left-aligned, 240px wide.
 * Mobile (<768px):  horizontal tab row across the top.
 */

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, Users, Flag } from 'lucide-react'

interface NavItem {
  label: string
  href: string
  icon: React.ReactNode
  /** Match any path that starts with this prefix */
  matchPrefix: string
}

const NAV_ITEMS: readonly NavItem[] = [
  {
    label: 'Ringkasan',
    href: '/admin',
    icon: <LayoutDashboard size={18} strokeWidth={2} aria-hidden="true" />,
    matchPrefix: '/admin',
  },
  {
    label: 'Pengguna',
    href: '/admin/pengguna',
    icon: <Users size={18} strokeWidth={2} aria-hidden="true" />,
    matchPrefix: '/admin/pengguna',
  },
  {
    label: 'Laporan',
    href: '/admin/laporan',
    icon: <Flag size={18} strokeWidth={2} aria-hidden="true" />,
    matchPrefix: '/admin/laporan',
  },
]

function isActive(pathname: string, item: NavItem): boolean {
  // /admin is an exact match only (avoid matching /admin/pengguna etc.)
  if (item.href === '/admin') {
    return pathname === '/admin'
  }
  return pathname === item.matchPrefix || pathname.startsWith(item.matchPrefix + '/')
}

export default function AdminSidebar() {
  const pathname = usePathname()

  return (
    <nav aria-label="Navigasi admin">
      {/* ──────────────────────────────────────────
          DESKTOP: vertical sidebar
          Hidden on mobile via CSS class
          ────────────────────────────────────────── */}
      <div
        className="admin-sidebar-desktop"
        style={{
          display: 'none', // overridden at ≥768px
          flexDirection: 'column',
          width: '240px',
          flexShrink: 0,
          borderRight: 'var(--border)',
          backgroundColor: 'var(--surface)',
          padding: 'var(--space-5) var(--space-3)',
          gap: 'var(--space-1)',
        }}
      >
        <p
          style={{
            fontSize: 'var(--text-xs)',
            fontWeight: 700,
            color: 'var(--ink-2)',
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            padding: '0 var(--space-3)',
            marginBottom: 'var(--space-3)',
          }}
        >
          Admin
        </p>
        {NAV_ITEMS.map((item) => {
          const active = isActive(pathname, item)
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-3)',
                padding: 'var(--space-3)',
                borderRadius: 'var(--radius-sm)',
                textDecoration: 'none',
                fontSize: 'var(--text-sm)',
                fontWeight: active ? 700 : 500,
                color: active ? 'var(--ink)' : 'var(--ink-2)',
                backgroundColor: active ? 'var(--primary)' : 'transparent',
                border: active ? 'var(--border)' : '2px solid transparent',
                boxShadow: active ? 'var(--shadow-sm)' : 'none',
                transition:
                  'background-color var(--dur-fast) var(--ease), color var(--dur-fast) var(--ease)',
              }}
              className="focus-ring"
            >
              {item.icon}
              {item.label}
            </Link>
          )
        })}
      </div>

      {/* ──────────────────────────────────────────
          MOBILE: horizontal tab row
          Hidden on desktop via CSS class
          ────────────────────────────────────────── */}
      <div
        className="admin-sidebar-mobile"
        role="tablist"
        aria-label="Navigasi admin"
        style={{
          display: 'flex', // overridden at ≥768px to none
          borderBottom: 'var(--border)',
          backgroundColor: 'var(--surface)',
          overflowX: 'auto',
        }}
      >
        {NAV_ITEMS.map((item) => {
          const active = isActive(pathname, item)
          return (
            <Link
              key={item.href}
              href={item.href}
              role="tab"
              aria-selected={active}
              aria-current={active ? 'page' : undefined}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-2)',
                padding: 'var(--space-3) var(--space-4)',
                textDecoration: 'none',
                fontSize: 'var(--text-sm)',
                fontWeight: active ? 700 : 500,
                color: active ? 'var(--ink)' : 'var(--ink-2)',
                borderBottom: active ? '3px solid var(--ink)' : '3px solid transparent',
                backgroundColor: active ? 'var(--primary)' : 'transparent',
                whiteSpace: 'nowrap',
                flexShrink: 0,
                transition:
                  'background-color var(--dur-fast) var(--ease), color var(--dur-fast) var(--ease)',
              }}
              className="focus-ring"
            >
              {item.icon}
              {item.label}
            </Link>
          )
        })}
      </div>

      {/* Responsive visibility */}
      <style>{`
        @media (min-width: 768px) {
          .admin-sidebar-desktop { display: flex !important; }
          .admin-sidebar-mobile  { display: none  !important; }
        }
      `}</style>
    </nav>
  )
}
