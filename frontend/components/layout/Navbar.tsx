'use client'

/**
 * components/layout/Navbar.tsx
 *
 * Desktop navigation bar.
 * Requirements: 3.1, 3.3, 3.4, 3.10, 3.11
 *
 * - Height: 64px desktop
 * - Border bottom: 2px --ink
 * - Left: logo
 * - Center (desktop): search input
 * - Right: "Unggah cerita" (user only), bell (placeholder), avatar menu
 * - Avatar menu: Dashboard, Notifikasi, Admin (admin only), Keluar
 * - Keluar → POST /auth/logout → redirect /masuk
 */

import { useState, useRef, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { Upload, ChevronDown, LogOut, LayoutDashboard, BellRing, ShieldCheck, Search } from 'lucide-react'
import type { Me } from '@/types/api'
import { api } from '@/lib/api'
import LoncengNotifikasi from '@/components/notifikasi/LoncengNotifikasi'

interface NavbarProps {
  me: Me | null
}

export default function Navbar({ me }: NavbarProps) {
  const [isAvatarMenuOpen, setIsAvatarMenuOpen] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const avatarMenuRef = useRef<HTMLDivElement>(null)

  // Close menu on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (avatarMenuRef.current && !avatarMenuRef.current.contains(e.target as Node)) {
        setIsAvatarMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Close menu on Escape
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setIsAvatarMenuOpen(false)
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [])

  const handleLogout = useCallback(async () => {
    setIsLoggingOut(true)
    try {
      await api.post('/auth/logout')
    } finally {
      window.location.href = '/masuk'
    }
  }, [])

  const isUser = me?.role === 'user'
  const isAdmin = me?.role === 'admin'

  const initials = me?.display_name
    ? me.display_name.slice(0, 2).toUpperCase()
    : '?'

  return (
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 50,
        height: '64px',
        backgroundColor: 'var(--surface)',
        borderBottom: 'var(--border)',
        display: 'flex',
        alignItems: 'center',
        padding: '0 var(--space-5)',
        gap: 'var(--space-4)',
      }}
    >
      {/* Logo */}
      <Link
        href="/"
        style={{
          fontFamily: 'var(--font-display)',
          fontWeight: 800,
          fontSize: 'var(--text-xl)',
          color: 'var(--ink)',
          textDecoration: 'none',
          letterSpacing: '-0.02em',
          flexShrink: 0,
        }}
        aria-label="Buku — Beranda"
      >
        Buku
      </Link>

      {/* Search (desktop only) */}
      <div
        role="search"
        style={{
          flex: 1,
          maxWidth: '400px',
          margin: '0 auto',
          position: 'relative',
          display: 'none',
        }}
        className="navbar-search"
      >
        <label htmlFor="navbar-search" style={{ position: 'absolute', left: '-9999px' }}>
          Cari cerita
        </label>
        <Search
          size={16}
          strokeWidth={2}
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: '12px',
            top: '50%',
            transform: 'translateY(-50%)',
            color: 'var(--ink-2)',
            pointerEvents: 'none',
          }}
        />
        <input
          id="navbar-search"
          type="search"
          placeholder="Cari cerita…"
          className="input-base"
          style={{ paddingLeft: '36px', height: '40px', minHeight: 'unset' }}
          aria-label="Cari cerita"
        />
      </div>

      {/* Spacer (mobile: push right items) */}
      <div style={{ flex: 1 }} aria-hidden="true" className="navbar-spacer" />

      {/* Right actions */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', flexShrink: 0 }}>
        {/* Unggah — user only (Req 3.3) */}
        {isUser && (
          <Link
            href="/unggah"
            className="btn-primary"
            style={{ height: '36px', padding: '0 14px', fontSize: 'var(--text-sm)' }}
            aria-label="Unggah cerita"
          >
            <Upload size={15} strokeWidth={2} aria-hidden="true" />
            <span className="navbar-upload-label">Unggah cerita</span>
          </Link>
        )}

        {/* Admin tab — admin only (Req 3.4) */}
        {isAdmin && (
          <Link
            href="/admin"
            className="btn-secondary"
            style={{ height: '36px', padding: '0 14px', fontSize: 'var(--text-sm)' }}
            aria-label="Panel Admin"
          >
            <ShieldCheck size={15} strokeWidth={2} aria-hidden="true" />
            <span>Admin</span>
          </Link>
        )}

        {/* Notification bell (Req 15.3–15.4) */}
        {me && <LoncengNotifikasi />}

        {/* Avatar menu (Req 3.10) */}
        {me ? (
          <div ref={avatarMenuRef} style={{ position: 'relative' }}>
            <button
              type="button"
              onClick={() => setIsAvatarMenuOpen((v) => !v)}
              aria-haspopup="menu"
              aria-expanded={isAvatarMenuOpen}
              aria-label={`Menu akun ${me.display_name}`}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-2)',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                padding: '4px var(--space-2)',
                borderRadius: 'var(--radius-sm)',
                color: 'var(--ink)',
              }}
              className="focus-ring"
            >
              {/* Avatar circle */}
              <span
                aria-hidden="true"
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: 'var(--radius-round)',
                  border: 'var(--border)',
                  backgroundColor: 'var(--sunken)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 'var(--text-xs)',
                  fontWeight: 700,
                  flexShrink: 0,
                  overflow: 'hidden',
                }}
              >
                {me.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={me.avatar_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  initials
                )}
              </span>
              <ChevronDown size={14} strokeWidth={2} aria-hidden="true" />
            </button>

            {/* Dropdown */}
            {isAvatarMenuOpen && (
              <div
                role="menu"
                aria-label="Menu akun"
                style={{
                  position: 'absolute',
                  right: 0,
                  top: 'calc(100% + var(--space-2))',
                  minWidth: '180px',
                  backgroundColor: 'var(--surface)',
                  border: 'var(--border)',
                  borderRadius: 'var(--radius-sm)',
                  boxShadow: 'var(--shadow-md)',
                  overflow: 'hidden',
                  zIndex: 100,
                }}
              >
                <Link
                  href="/dashboard"
                  role="menuitem"
                  onClick={() => setIsAvatarMenuOpen(false)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-3)',
                    padding: 'var(--space-3) var(--space-4)',
                    color: 'var(--ink)',
                    textDecoration: 'none',
                    fontSize: 'var(--text-sm)',
                  }}
                  className="focus-ring"
                >
                  <LayoutDashboard size={16} strokeWidth={2} aria-hidden="true" />
                  Dashboard
                </Link>
                <Link
                  href="/notifikasi"
                  role="menuitem"
                  onClick={() => setIsAvatarMenuOpen(false)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-3)',
                    padding: 'var(--space-3) var(--space-4)',
                    color: 'var(--ink)',
                    textDecoration: 'none',
                    fontSize: 'var(--text-sm)',
                  }}
                  className="focus-ring"
                >
                  <BellRing size={16} strokeWidth={2} aria-hidden="true" />
                  Notifikasi
                </Link>
                {/* Admin only (Req 3.10) */}
                {isAdmin && (
                  <Link
                    href="/admin"
                    role="menuitem"
                    onClick={() => setIsAvatarMenuOpen(false)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 'var(--space-3)',
                      padding: 'var(--space-3) var(--space-4)',
                      color: 'var(--ink)',
                      textDecoration: 'none',
                      fontSize: 'var(--text-sm)',
                    }}
                    className="focus-ring"
                  >
                    <ShieldCheck size={16} strokeWidth={2} aria-hidden="true" />
                    Admin
                  </Link>
                )}
                <div style={{ height: '1px', backgroundColor: 'var(--line)' }} />
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleLogout}
                  disabled={isLoggingOut}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-3)',
                    padding: 'var(--space-3) var(--space-4)',
                    color: 'var(--danger)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: 'var(--text-sm)',
                    width: '100%',
                    textAlign: 'left',
                  }}
                  className="focus-ring"
                >
                  <LogOut size={16} strokeWidth={2} aria-hidden="true" />
                  {isLoggingOut ? 'Keluar…' : 'Keluar'}
                </button>
              </div>
            )}
          </div>
        ) : (
          <Link href="/masuk" className="btn-secondary" style={{ height: '36px', padding: '0 14px', fontSize: 'var(--text-sm)' }}>
            Masuk
          </Link>
        )}
      </div>

      {/* Responsive styles via global CSS trick */}
      <style>{`
        @media (min-width: 640px) {
          .navbar-search { display: flex !important; }
          .navbar-spacer { display: none !important; }
        }
        @media (max-width: 639px) {
          .navbar-upload-label { display: none; }
        }
      `}</style>
    </header>
  )
}
