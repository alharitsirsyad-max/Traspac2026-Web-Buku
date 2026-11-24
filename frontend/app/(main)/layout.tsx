/**
 * app/(main)/layout.tsx
 *
 * Main layout: Navbar + BannerPeringatan (if pending_sanction) + children + BottomNav
 * Requirements: 6.1–6.5
 */

'use client'

import Navbar from '@/components/layout/Navbar'
import BottomNav from '@/components/layout/BottomNav'
import BannerPeringatan from '@/components/layout/BannerPeringatan'
import SlowServerBanner from '@/components/ui/SlowServerBanner'
import { useMe } from '@/hooks/useMe'

export default function MainLayout({ children }: { children: React.ReactNode }) {
  const { me, hasPendingSanction } = useMe()

  return (
    <div
      style={{
        minHeight: '100dvh',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Skip-to-main-content link for keyboard users */}
      <a href="#main-content" className="skip-to-main">
        Langsung ke konten utama
      </a>

      {/* Top navigation */}
      <Navbar me={me} />

      {/* Warning banner — sticky below navbar (Req 3.9, 14.1) */}
      {hasPendingSanction && me?.pending_sanction && (
        <BannerPeringatan sanction={me.pending_sanction} />
      )}

      {/* Page content */}
      <main
        id="main-content"
        style={{ flex: 1 }}
        className="main-content"
      >
        {children}
      </main>

      {/* Mobile bottom navigation */}
      <BottomNav me={me} />

      {/* Slow-server banner — fixed bottom overlay, app-wide */}
      <SlowServerBanner />

      {/* Only add bottom padding on mobile to clear the fixed BottomNav */}
      <style>{`
        @media (max-width: 639px) {
          .main-content { padding-bottom: 60px; }
        }
      `}</style>
    </div>
  )
}
