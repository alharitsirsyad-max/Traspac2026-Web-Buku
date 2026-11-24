'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { Maximize2, ExternalLink } from 'lucide-react'
import Button from '@/components/ui/Button'
import api from '@/lib/api'
import type { ReadUrlResponse } from '@/types/api'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface PembacaPDFProps {
  publicId: string
}

type ViewerState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'viewing'; presignedUrl: string; expiresAt: Date }
  | { status: 'error'; message: string }

// ---------------------------------------------------------------------------
// Countdown helpers
// ---------------------------------------------------------------------------

function secondsRemaining(expiresAt: Date): number {
  return Math.max(0, Math.floor((expiresAt.getTime() - Date.now()) / 1000))
}

function formatCountdown(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function PembacaPDF({ publicId }: PembacaPDFProps): React.ReactElement {
  const [state, setState] = useState<ViewerState>({ status: 'idle' })
  const [countdown, setCountdown] = useState(0)
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  // Track if a refresh is already in flight to avoid double-fetching
  const refreshingRef = useRef(false)

  const fetchReadUrl = useCallback(async () => {
    if (refreshingRef.current) return
    refreshingRef.current = true

    try {
      const { data } = await api.get<ReadUrlResponse>(`/stories/${publicId}/read`)
      const expiresAt = new Date(data.expires_at)
      setState({ status: 'viewing', presignedUrl: data.presigned_url, expiresAt })
      setCountdown(secondsRemaining(expiresAt))
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Gagal memuat PDF. Coba lagi.'
      setState({ status: 'error', message })
    } finally {
      refreshingRef.current = false
    }
  }, [publicId])

  const handleReadClick = useCallback(async () => {
    setState({ status: 'loading' })
    await fetchReadUrl()
  }, [fetchReadUrl])

  const handleIframeError = useCallback(() => {
    fetchReadUrl()
  }, [fetchReadUrl])

  const handleFullscreen = useCallback(() => {
    iframeRef.current?.requestFullscreen?.()
  }, [])

  const handleNewTab = useCallback(() => {
    if (state.status === 'viewing') {
      window.open(state.presignedUrl, '_blank')
    }
  }, [state])

  // Countdown ticker + auto-refresh trigger
  useEffect(() => {
    if (state.status !== 'viewing') {
      if (intervalRef.current !== null) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
      return
    }

    const { expiresAt } = state

    intervalRef.current = setInterval(() => {
      const secs = secondsRemaining(expiresAt)
      setCountdown(secs)

      if (secs < 60) {
        fetchReadUrl()
      }
    }, 1000)

    return () => {
      if (intervalRef.current !== null) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }
  }, [state, fetchReadUrl])

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  if (state.status === 'idle') {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-4)' }}>
        <Button onClick={handleReadClick}>Baca cerita</Button>
      </div>
    )
  }

  if (state.status === 'loading') {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-4)' }}>
        <Button loading onClick={() => {}}>Baca cerita</Button>
      </div>
    )
  }

  if (state.status === 'error') {
    return (
      <div
        role="alert"
        style={{
          padding: 'var(--space-4)',
          border: 'var(--border)',
          borderRadius: 'var(--radius-md)',
          backgroundColor: 'var(--surface)',
          color: 'var(--ink)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 'var(--space-3)',
        }}
      >
        <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: 'var(--text-sm)' }}>
          {state.message}
        </p>
        <Button variant="secondary" onClick={handleReadClick}>
          Coba lagi
        </Button>
      </div>
    )
  }

  // status === 'viewing'
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-2)',
      }}
    >
      {/* Toolbar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 'var(--space-2)',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
        }}
      >
        {/* Countdown */}
        <span
          data-testid="countdown"
          style={{
            fontFamily: 'var(--font-body)',
            fontSize: 'var(--text-sm)',
            color: countdown < 60 ? 'var(--danger, #c0392b)' : 'var(--ink-2)',
          }}
          aria-live="polite"
          aria-label={`Sesi berakhir dalam ${formatCountdown(countdown)}`}
        >
          {`Sesi: ${formatCountdown(countdown)}`}
        </span>

        {/* Action buttons */}
        <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
          <Button
            variant="secondary"
            onClick={handleFullscreen}
            aria-label="Layar penuh"
          >
            <Maximize2 size={16} aria-hidden="true" />
            <span style={{ marginLeft: 'var(--space-1)' }}>Layar penuh</span>
          </Button>

          <Button
            variant="secondary"
            onClick={handleNewTab}
            aria-label="Buka di tab baru"
          >
            <ExternalLink size={16} aria-hidden="true" />
            <span style={{ marginLeft: 'var(--space-1)' }}>Buka di tab baru</span>
          </Button>
        </div>
      </div>

      {/* PDF iframe */}
      <div
        style={{
          border: 'var(--border)',
          borderRadius: 'var(--radius-md)',
          overflow: 'hidden',
        }}
      >
        <iframe
          ref={iframeRef}
          src={state.presignedUrl}
          title="Pembaca PDF"
          onError={handleIframeError}
          style={{
            width: '100%',
            height: '75vh',
            minHeight: 480,
            border: 'none',
            display: 'block',
          }}
        />
      </div>
    </div>
  )
}
