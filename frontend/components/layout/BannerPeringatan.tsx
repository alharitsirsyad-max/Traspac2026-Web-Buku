'use client'

/**
 * components/layout/BannerPeringatan.tsx
 *
 * Sticky warning banner shown below navbar when user has a pending sanction.
 * Requirements: 3.9, 14.1–14.3, 14.7
 *
 * - Background: --danger-tint, border 2px --ink
 * - Shows: reason, effective_at, duration, live countdown (hh:mm:ss)
 * - Dismissable per session tab via sessionStorage
 * - Reappears on tab reload / refresh
 * - Countdown updates every second
 */

import { useState, useEffect, useCallback } from 'react'
import { AlertTriangle, X } from 'lucide-react'
import type { PendingSanction } from '@/types/api'

const SESSION_KEY = 'buku:banner-dismissed'

interface BannerPeringatanProps {
  sanction: PendingSanction
}

function formatCountdown(ms: number): string {
  if (ms <= 0) return '00:00:00'
  const totalSeconds = Math.floor(ms / 1000)
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  return [hours, minutes, seconds].map((n) => String(n).padStart(2, '0')).join(':')
}

function formatDateTime(isoString: string): string {
  try {
    return new Date(isoString).toLocaleString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return isoString
  }
}

export default function BannerPeringatan({ sanction }: BannerPeringatanProps) {
  const [isDismissed, setIsDismissed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false
    return sessionStorage.getItem(SESSION_KEY) === '1'
  })

  const effectiveAt = new Date(sanction.effective_at).getTime()
  const [remaining, setRemaining] = useState<number>(() => effectiveAt - Date.now())

  useEffect(() => {
    const interval = setInterval(() => {
      setRemaining(effectiveAt - Date.now())
    }, 1000)
    return () => clearInterval(interval)
  }, [effectiveAt])

  const handleDismiss = useCallback(() => {
    sessionStorage.setItem(SESSION_KEY, '1')
    setIsDismissed(true)
  }, [])

  if (isDismissed) return null

  const isExpired = remaining <= 0

  return (
    <div
      role="alert"
      aria-live="polite"
      style={{
        position: 'sticky',
        top: '64px',
        zIndex: 40,
        backgroundColor: 'var(--danger-tint)',
        border: 'var(--border)',
        borderTop: 'none',
        padding: 'var(--space-3) var(--space-5)',
        display: 'flex',
        alignItems: 'flex-start',
        gap: 'var(--space-3)',
      }}
    >
      {/* Icon */}
      <AlertTriangle
        size={20}
        strokeWidth={2}
        aria-hidden="true"
        style={{ color: 'var(--danger)', flexShrink: 0, marginTop: '2px' }}
      />

      {/* Content */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontWeight: 600, color: 'var(--ink)', marginBottom: 'var(--space-1)' }}>
          Akunmu akan diblokir
        </p>
        <p style={{ fontSize: 'var(--text-sm)', color: 'var(--ink)' }}>
          <strong>Alasan:</strong> {sanction.reason}
        </p>
        <p style={{ fontSize: 'var(--text-sm)', color: 'var(--ink)' }}>
          <strong>Berlaku:</strong> {formatDateTime(sanction.effective_at)}
          {sanction.type === 'temporary' && sanction.expires_at && (
            <> — berakhir {formatDateTime(sanction.expires_at)}</>
          )}
          {sanction.type === 'permanent' && <> (permanen)</>}
        </p>
        {!isExpired && (
          <p
            style={{ fontSize: 'var(--text-sm)', color: 'var(--danger)', fontVariantNumeric: 'tabular-nums', marginTop: 'var(--space-1)' }}
            aria-label={`Hitung mundur: ${formatCountdown(remaining)}`}
          >
            <strong>Tersisa:</strong>{' '}
            <span data-testid="countdown">{formatCountdown(remaining)}</span>
          </p>
        )}
        <a
          href="#"
          style={{
            fontSize: 'var(--text-sm)',
            color: 'var(--link)',
            marginTop: 'var(--space-1)',
            display: 'inline-block',
          }}
          aria-label="Lihat detail sanksi"
        >
          Lihat detail
        </a>
      </div>

      {/* Dismiss button */}
      <button
        type="button"
        onClick={handleDismiss}
        aria-label="Sembunyikan peringatan"
        style={{
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          padding: 'var(--space-1)',
          color: 'var(--ink)',
          flexShrink: 0,
          borderRadius: 'var(--radius-xs)',
        }}
        className="focus-ring"
      >
        <X size={18} strokeWidth={2} aria-hidden="true" />
      </button>
    </div>
  )
}
