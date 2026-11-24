/**
 * Halaman 404 (not-found.tsx) — Requirement 6.7
 *
 * Ditampilkan oleh Next.js App Router saat rute tidak ditemukan.
 * Pesan spesifik + MascotSlot mascot-404 + link kembali ke beranda.
 */

import Link from 'next/link'
import MascotSlot from '@/components/ui/MascotSlot'

export default function NotFound() {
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
          Halaman tidak ditemukan
        </h1>

        <p
          style={{
            fontFamily: 'var(--font-body)',
            fontSize: 'var(--text-base)',
            color: 'var(--ink-2)',
            margin: 0,
          }}
        >
          Halaman yang kamu cari tidak ada atau sudah dipindahkan.
        </p>

        <Link
          href="/"
          className="btn-primary"
          style={{ textDecoration: 'none' }}
        >
          Kembali ke beranda
        </Link>
      </div>
    </main>
  )
}
