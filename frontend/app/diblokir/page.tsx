'use client'

/**
 * Halaman Diblokir (/diblokir) — Requirement 6.6
 *
 * Menampilkan:
 * - Judul "Akunmu sedang diblokir"
 * - Alasan blokir (dari pending_sanction jika tersedia)
 * - Waktu berakhir: tanggal atau "Permanen" jika expires_at null
 * - MascotSlot mascot-blocked
 * - Tombol "Keluar" → POST /auth/logout → redirect ke /masuk
 */

import { useMe } from '@/hooks/useMe'
import Button from '@/components/ui/Button'
import MascotSlot from '@/components/ui/MascotSlot'
import { api } from '@/lib/api'
import { useState } from 'react'

function formatExpiry(expiresAt: string | null | undefined): string {
  if (!expiresAt) return 'Permanen'
  return new Date(expiresAt).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

export default function DiblokirPage() {
  const { me, isLoading } = useMe()
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  const sanction = me?.pending_sanction ?? null

  const handleLogout = async () => {
    setIsLoggingOut(true)
    try {
      await api.post('/auth/logout')
    } catch {
      // proceed to redirect regardless
    }
    window.location.href = '/masuk'
  }

  return (
    <main
      style={{
        minHeight: '100vh',
        backgroundColor: 'var(--paper)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 'var(--space-5)',
      }}
    >
      <div
        style={{
          backgroundColor: 'var(--surface)',
          border: 'var(--border)',
          borderRadius: 'var(--radius-md)',
          boxShadow: 'var(--shadow-md)',
          padding: 'var(--space-6)',
          width: '100%',
          maxWidth: '480px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 'var(--space-5)',
          textAlign: 'center',
        }}
      >
        <MascotSlot name="mascot-blocked" />

        <h1
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 'var(--text-2xl)',
            fontWeight: 800,
            color: 'var(--ink)',
            margin: 0,
          }}
        >
          Akunmu sedang diblokir
        </h1>

        {!isLoading && sanction?.reason && (
          <p
            style={{
              fontFamily: 'var(--font-body)',
              fontSize: 'var(--text-base)',
              color: 'var(--ink-2)',
              margin: 0,
            }}
          >
            {sanction.reason}
          </p>
        )}

        <p
          style={{
            fontFamily: 'var(--font-body)',
            fontSize: 'var(--text-sm)',
            color: 'var(--ink-3)',
            margin: 0,
          }}
        >
          {isLoading
            ? 'Memuat...'
            : `Berlaku hingga: ${formatExpiry(sanction?.expires_at)}`}
        </p>

        <Button
          variant="danger"
          loading={isLoggingOut}
          onClick={handleLogout}
          style={{ width: '100%' }}
        >
          Keluar
        </Button>
      </div>
    </main>
  )
}
