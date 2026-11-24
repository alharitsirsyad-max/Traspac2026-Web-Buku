'use client'

/**
 * components/notifikasi/LoncengNotifikasi.tsx
 *
 * Notification bell with unread badge + dropdown (desktop) / navigate (mobile).
 * Requirements: 15.3–15.4
 *
 * - Shows numeric badge capped at "99+"
 * - aria-live="polite" on badge (Req 15.2)
 * - Desktop click → DropdownNotifikasi panel
 * - Mobile (< 640px) click → router.push('/notifikasi')
 * - Closes dropdown on Escape / outside click
 */

import { useState, useRef, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { Bell } from 'lucide-react'
import { useNotifications } from '@/hooks/useNotifications'
import DropdownNotifikasi from './DropdownNotifikasi'

function formatBadge(count: number): string {
  if (count <= 0) return ''
  if (count > 99) return '99+'
  return String(count)
}

export default function LoncengNotifikasi() {
  const { unreadCount } = useNotifications()
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const router = useRouter()

  const badgeLabel = formatBadge(unreadCount)
  const ariaLabel =
    unreadCount > 0
      ? `Notifikasi, ${unreadCount > 99 ? 'lebih dari 99' : unreadCount} belum dibaca`
      : 'Notifikasi'

  // Close on outside click
  useEffect(() => {
    if (!isOpen) return
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isOpen])

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setIsOpen(false)
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isOpen])

  const handleClick = useCallback(() => {
    // On mobile (< 640px) navigate directly; on desktop toggle dropdown
    if (typeof window !== 'undefined' && window.innerWidth < 640) {
      router.push('/notifikasi')
    } else {
      setIsOpen((v) => !v)
    }
  }, [router])

  const handleClose = useCallback(() => setIsOpen(false), [])

  return (
    <div ref={containerRef} style={{ position: 'relative' }}>
      <button
        type="button"
        onClick={handleClick}
        aria-label={ariaLabel}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        style={{
          position: 'relative',
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          padding: 'var(--space-2)',
          color: 'var(--ink)',
          borderRadius: 'var(--radius-sm)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
        className="focus-ring"
      >
        <Bell size={20} strokeWidth={2} aria-hidden="true" />

        {/* Badge */}
        {badgeLabel && (
          <span
            aria-live="polite"
            aria-atomic="true"
            style={{
              position: 'absolute',
              top: '2px',
              right: '2px',
              minWidth: '16px',
              height: '16px',
              padding: '0 3px',
              backgroundColor: 'var(--danger)',
              color: 'var(--surface)',
              fontSize: '10px',
              fontWeight: 700,
              lineHeight: '16px',
              textAlign: 'center',
              borderRadius: 'var(--radius-round)',
              border: '1.5px solid var(--surface)',
              pointerEvents: 'none',
            }}
          >
            {badgeLabel}
          </span>
        )}

        {/* Screen-reader live region (always present, hidden visually) */}
        <span
          aria-live="polite"
          aria-atomic="true"
          style={{
            position: 'absolute',
            left: '-9999px',
            width: '1px',
            height: '1px',
            overflow: 'hidden',
          }}
        >
          {unreadCount > 0 ? `${unreadCount > 99 ? 'Lebih dari 99' : unreadCount} notifikasi belum dibaca` : ''}
        </span>
      </button>

      {/* Dropdown — desktop only (rendered but visually hidden via isOpen state) */}
      {isOpen && <DropdownNotifikasi onClose={handleClose} />}
    </div>
  )
}
