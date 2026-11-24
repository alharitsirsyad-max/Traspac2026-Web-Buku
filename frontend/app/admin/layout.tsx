/**
 * app/admin/layout.tsx
 *
 * Admin area layout.
 * Requirements: 16.1
 *
 * Desktop (≥768px): two-column — AdminSidebar left, content right.
 * Mobile (<768px):  AdminSidebar renders horizontal tabs above content.
 *
 * Auth guard: handled entirely by middleware.ts (role check).
 * This layout does not re-implement auth checks.
 */

'use client'

import AdminSidebar from '@/components/layout/AdminSidebar'
import SlowServerBanner from '@/components/ui/SlowServerBanner'

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        minHeight: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: 'var(--paper)',
      }}
    >
      {/* Skip-to-main-content link for keyboard users */}
      <a href="#main-content" className="skip-to-main">
        Langsung ke konten utama
      </a>

      {/* Mobile: sidebar renders its own tabs on top */}
      {/* Desktop: sidebar is part of the two-column flex row */}
      <div
        className="admin-layout-inner"
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column', // overridden to row at ≥768px
        }}
      >
        <AdminSidebar />

        <main
          id="main-content"
          style={{
            flex: 1,
            padding: 'var(--space-5)',
            minWidth: 0, // prevent flex overflow
            overflowX: 'hidden', // guard against wide tables on mobile
          }}
        >
          {children}
        </main>
      </div>

      {/* Switch layout direction at desktop */}
      <style>{`
        @media (min-width: 768px) {
          .admin-layout-inner {
            flex-direction: row !important;
            align-items: flex-start;
          }
        }
      `}</style>

      {/* Slow-server banner — fixed bottom overlay, app-wide */}
      <SlowServerBanner />
    </div>
  )
}
