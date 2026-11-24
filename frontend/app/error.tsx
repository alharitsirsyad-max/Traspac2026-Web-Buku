'use client'

/**
 * Halaman Error 500 (error.tsx) — Requirement 6.7
 *
 * Next.js App Router error boundary — WAJIB "use client".
 * Menerima props error + reset dari Next.js.
 * Pesan generik (tidak mengekspos detail teknis) + MascotSlot mascot-404
 * + tombol "Coba lagi" (memanggil reset()) + link kembali ke beranda.
 */

import MascotSlot from '@/components/ui/MascotSlot'
import Button from '@/components/ui/Button'

interface ErrorPageProps {
  error: Error & { digest?: string }
  reset: () => void
}

export default function ErrorPage({ reset }: ErrorPageProps) {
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
        <MascotSlot name="mascot-404" />

        <h1
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 'var(--text-2xl)',
            fontWeight: 800,
            color: 'var(--ink)',
            margin: 0,
          }}
        >
          Terjadi kesalahan
        </h1>

        <p
          style={{
            fontFamily: 'var(--font-body)',
            fontSize: 'var(--text-base)',
            color: 'var(--ink-2)',
            margin: 0,
          }}
        >
          Ada sesuatu yang tidak beres. Silakan coba lagi.
        </p>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-3)',
            width: '100%',
          }}
        >
          <Button variant="primary" onClick={reset} style={{ width: '100%' }}>
            Coba lagi
          </Button>

          <a
            href="/"
            className="btn-secondary"
            style={{ textDecoration: 'none', textAlign: 'center' }}
          >
            Kembali ke beranda
          </a>
        </div>
      </div>
    </main>
  )
}
