'use client'

/**
 * components/layout/BottomNav.tsx
 *
 * Mobile bottom navigation bar (hidden on desktop ≥ 640px).
 * Requirements: 3.2, 3.3, 3.4
 *
 * 4 items: Beranda, Unggah (user only), Notifikasi, Dashboard
 * Active: 3px top line + --primary background on icon container
 */

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Home, Upload, Bell, LayoutDashboard } from 'lucide-react'
import type { Me } from '@/types/api'

interface BottomNavProps {
  me: Me | null
}

interface NavItem {
  label: string
  href: string
  icon: React.ReactNode
  userOnly?: boolean
}

export default function BottomNav({ me }: BottomNavProps) {
  const pathname = usePathname()
  const isUser = me?.role === 'user'

  const items: NavItem[] = [
    {
      label: 'Beranda',
      href: '/',
      icon: <Home size={22} strokeWidth={2} aria-hidden="true" />,
    },
    {
      label: 'Unggah',
      href: '/unggah',
      icon: <Upload size={22} strokeWidth={2} aria-hidden="true" />,
      userOnly: true,
    },
    {
      label: 'Notifikasi',
      href: '/notifikasi',
      icon: <Bell size={22} strokeWidth={2} aria-hidden="true" />,
    },
    {
      label: 'Dashboard',
      href: '/dashboard',
      icon: <LayoutDashboard size={22} strokeWidth={2} aria-hidden="true" />,
    },
  ]

  const visibleItems = items.filter((item) => {
    if (item.userOnly) return isUser
    return true
  })

  return (
    <nav
      aria-label="Navigasi bawah"
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        height: '60px',
        backgroundColor: 'var(--surface)',
        borderTop: 'var(--border)',
        display: 'flex',
        zIndex: 50,
      }}
      className="bottom-nav"
    >
      {visibleItems.map((item) => {
        const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href))
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-label={item.label}
            aria-current={isActive ? 'page' : undefined}
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 'var(--space-1)',
              textDecoration: 'none',
              color: isActive ? 'var(--ink)' : 'var(--ink-2)',
              borderTop: isActive ? '3px solid var(--ink)' : '3px solid transparent',
              backgroundColor: isActive ? 'var(--primary)' : 'transparent',
              transition: 'background-color var(--dur-fast) var(--ease)',
              paddingTop: '4px',
              position: 'relative',
            }}
            className="focus-ring"
          >
            {item.icon}
            <span style={{ fontSize: 'var(--text-xs)', fontWeight: isActive ? 600 : 400, lineHeight: 1 }}>
              {item.label}
            </span>
          </Link>
        )
      })}

      {/* Hide on desktop */}
      <style>{`
        @media (min-width: 640px) {
          .bottom-nav { display: none !important; }
        }
      `}</style>
    </nav>
  )
}
