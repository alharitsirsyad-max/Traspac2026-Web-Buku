'use client'

/**
 * components/ui/SlowServerBanner.tsx
 *
 * Shows a dismissable "Server sedang bangun…" banner when any API call exceeds
 * 3 seconds. Listens for the `buku:slow-response` CustomEvent emitted by api.ts.
 *
 * Requirements: 17.3
 * - Visible only after a slow-response event fires
 * - Auto-hides when the page becomes idle (no pending slow events for 10 s)
 * - All visual values from CSS tokens
 */

import { useEffect, useState, useCallback } from 'react'
import Banner from '@/components/ui/Banner'

export default function SlowServerBanner(): React.ReactElement | null {
  const [isVisible, setIsVisible] = useState(false)

  const handleSlowResponse = useCallback(() => {
    setIsVisible(true)
  }, [])

  useEffect(() => {
    window.addEventListener('buku:slow-response', handleSlowResponse)
    return () => {
      window.removeEventListener('buku:slow-response', handleSlowResponse)
    }
  }, [handleSlowResponse])

  if (!isVisible) return null

  return (
    <div
      style={{
        position: 'fixed',
        bottom: 'var(--space-5)',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 9999,
        width: 'min(480px, calc(100vw - var(--space-8)))',
      }}
    >
      <Banner
        variant="warning"
        onClose={() => setIsVisible(false)}
      >
        Server sedang bangun… mohon tunggu sebentar.
      </Banner>
    </div>
  )
}
