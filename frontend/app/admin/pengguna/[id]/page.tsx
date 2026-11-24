'use client'

/**
 * app/admin/pengguna/[id]/page.tsx — Halaman Detail Pengguna
 *
 * Requirements: 16.4–16.7
 * - GET /admin/users/:id  (via useAdminUserDetail)
 * - Profil + daftar cerita + riwayat sanksi
 * - Tombol "Blokir pengguna" (tersembunyi jika diri sendiri atau admin)
 * - Batalkan sanksi aktif → DELETE /admin/sanctions/:id
 *
 * Note: `showBlockModal` state is wired here; ModalBlokir is implemented in Task 39.
 */

import { use, useCallback, useState } from 'react'
import { useAdminUserDetail } from '@/hooks/useAdminUserDetail'
import { useMe } from '@/hooks/useMe'
import { DetailPengguna, DetailPenggunaSkeleton } from '@/components/admin/DetailPengguna'
import Banner from '@/components/ui/Banner'
import Button from '@/components/ui/Button'
import { useToast } from '@/components/ui/ToastProvider'

// ─── Page ─────────────────────────────────────────────────────────────────────

interface PageProps {
  params: Promise<{ id: string }>
}

export default function AdminDetailPenggunaPage({ params }: PageProps): React.ReactElement {
  const { id } = use(params)
  const { toast } = useToast()

  const { me } = useMe()
  const { user, isLoading, error, mutate, revokeSanction } = useAdminUserDetail(id)

  // Task 39 will replace this with the real ModalBlokir component
  const [showBlockModal, setShowBlockModal] = useState(false)

  const handleBlockClick = useCallback(() => {
    setShowBlockModal(true)
  }, [])

  const handleRevokeSanction = useCallback(
    async (sanctionId: string): Promise<void> => {
      try {
        await revokeSanction(sanctionId)
        toast('Sanksi berhasil dibatalkan.', 'success')
      } catch {
        toast('Gagal membatalkan sanksi. Coba lagi.', 'error')
      }
    },
    [revokeSanction, toast]
  )

  // ── Loading ──────────────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div>
        <BackLink />
        <div style={{ marginTop: 'var(--space-5)' }}>
          <DetailPenggunaSkeleton />
        </div>
      </div>
    )
  }

  // ── Error ────────────────────────────────────────────────────────────────────
  if (error || !user) {
    return (
      <div>
        <BackLink />
        <div
          role="alert"
          style={{ marginTop: 'var(--space-5)', maxWidth: 480 }}
        >
          <Banner
            variant="error"
            action={
              <Button variant="secondary" onClick={() => mutate()}>
                Coba lagi
              </Button>
            }
          >
            Gagal memuat detail pengguna. Periksa koneksimu dan coba lagi.
          </Banner>
        </div>
      </div>
    )
  }

  // ── Happy path ───────────────────────────────────────────────────────────────
  return (
    <div>
      <BackLink />
      <div style={{ marginTop: 'var(--space-5)' }}>
        <DetailPengguna
          user={user}
          currentAdminId={me?.id ?? ''}
          onBlockClick={handleBlockClick}
          onRevokeSanction={handleRevokeSanction}
        />
      </div>

      {/* ModalBlokir placeholder — implemented in Task 39 */}
      {showBlockModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Blokir pengguna"
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 50,
          }}
        >
          <div
            style={{
              backgroundColor: 'var(--surface)',
              border: '2px solid var(--ink)',
              borderRadius: 'var(--radius-md)',
              boxShadow: 'var(--shadow-lg)',
              padding: 'var(--space-6)',
              maxWidth: 480,
              width: '100%',
              margin: '0 var(--space-4)',
            }}
          >
            <p
              style={{
                fontFamily: 'var(--font-body)',
                fontSize: 'var(--text-sm)',
                color: 'var(--ink-2)',
                margin: '0 0 var(--space-4) 0',
              }}
            >
              Modal Blokir akan tersedia setelah Task 39 diimplementasikan.
            </p>
            <Button variant="ghost" onClick={() => setShowBlockModal(false)}>
              Tutup
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Back link ────────────────────────────────────────────────────────────────

function BackLink(): React.ReactElement {
  return (
    <a
      href="/admin/pengguna"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 'var(--space-1)',
        fontFamily: 'var(--font-body)',
        fontSize: 'var(--text-sm)',
        color: 'var(--link)',
        textDecoration: 'none',
      }}
    >
      ← Kembali ke daftar pengguna
    </a>
  )
}
