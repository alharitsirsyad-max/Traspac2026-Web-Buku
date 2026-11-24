'use client'

/**
 * app/admin/pengguna/page.tsx — Halaman Manajemen Pengguna (/admin/pengguna)
 *
 * Requirements: 16.3–16.4
 * - GET /admin/users dengan cursor + pencarian + filter
 * - Desktop: TabelPengguna
 * - Mobile: TabelPengguna (renders card list automatically)
 */

import { useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import TabelPengguna from '@/components/admin/TabelPengguna'
import Button from '@/components/ui/Button'
import Banner from '@/components/ui/Banner'
import { useAdminUsers } from '@/hooks/useAdminUsers'
import type { UserRole } from '@/types/api'

// ─── Filter bar ───────────────────────────────────────────────────────────────

interface FilterBarProps {
  q: string
  role: UserRole | ''
  status: 'blocked' | 'active' | ''
  onQChange: (v: string) => void
  onRoleChange: (v: UserRole | '') => void
  onStatusChange: (v: 'blocked' | 'active' | '') => void
  onReset: () => void
}

function FilterBar({
  q,
  role,
  status,
  onQChange,
  onRoleChange,
  onStatusChange,
  onReset,
}: FilterBarProps) {
  const hasFilter = q !== '' || role !== '' || status !== ''

  const inputStyle: React.CSSProperties = {
    height: 40,
    border: '2px solid var(--ink)',
    borderRadius: 'var(--radius-sm)',
    backgroundColor: 'var(--surface)',
    padding: '0 var(--space-3)',
    fontFamily: 'var(--font-body)',
    fontSize: 'var(--text-sm)',
    color: 'var(--ink)',
    outline: 'none',
  }

  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: 'var(--space-3)',
        alignItems: 'center',
        marginBottom: 'var(--space-4)',
      }}
    >
      {/* Search */}
      <input
        type="search"
        aria-label="Cari pengguna"
        placeholder="Cari nama atau email…"
        value={q}
        onChange={(e) => onQChange(e.target.value)}
        style={{ ...inputStyle, minWidth: 200, flex: '1 1 200px' }}
      />

      {/* Role filter */}
      <select
        aria-label="Filter peran"
        value={role}
        onChange={(e) => onRoleChange(e.target.value as UserRole | '')}
        style={{ ...inputStyle, cursor: 'pointer' }}
      >
        <option value="">Semua peran</option>
        <option value="user">User</option>
        <option value="admin">Admin</option>
      </select>

      {/* Status filter */}
      <select
        aria-label="Filter status"
        value={status}
        onChange={(e) => onStatusChange(e.target.value as 'blocked' | 'active' | '')}
        style={{ ...inputStyle, cursor: 'pointer' }}
      >
        <option value="">Semua status</option>
        <option value="active">Aktif</option>
        <option value="blocked">Terblokir</option>
      </select>

      {hasFilter && (
        <Button variant="ghost" onClick={onReset}>
          Reset filter
        </Button>
      )}
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AdminPenggunaPage() {
  const router = useRouter()

  const [q, setQ] = useState('')
  const [role, setRole] = useState<UserRole | ''>('')
  const [status, setStatus] = useState<'blocked' | 'active' | ''>('')

  const { users, isLoading, isLoadingMore, error, loadMore, hasMore, mutate } = useAdminUsers({
    q: q || undefined,
    role: role || undefined,
    status: status || undefined,
    limit: 20,
  })

  const handleUserClick = useCallback(
    (userId: string) => {
      router.push(`/admin/pengguna/${userId}`)
    },
    [router]
  )

  const handleReset = useCallback(() => {
    setQ('')
    setRole('')
    setStatus('')
  }, [])

  return (
    <section aria-labelledby="admin-pengguna-heading">
      <h1
        id="admin-pengguna-heading"
        style={{
          fontFamily: 'var(--font-heading)',
          fontSize: 'var(--text-2xl)',
          fontWeight: 700,
          color: 'var(--ink)',
          margin: '0 0 var(--space-5) 0',
        }}
      >
        Pengguna
      </h1>

      <FilterBar
        q={q}
        role={role}
        status={status}
        onQChange={setQ}
        onRoleChange={setRole}
        onStatusChange={setStatus}
        onReset={handleReset}
      />

      {/* Error state */}
      {error && !isLoading && users.length === 0 && (
        <div style={{ maxWidth: 480, marginBottom: 'var(--space-4)' }}>
          <Banner
            variant="error"
            action={
              <Button variant="secondary" onClick={() => mutate()}>
                Coba lagi
              </Button>
            }
          >
            Gagal memuat daftar pengguna. Periksa koneksimu dan coba lagi.
          </Banner>
        </div>
      )}

      {/* Empty state */}
      {!isLoading && !error && users.length === 0 && (
        <p
          style={{
            fontFamily: 'var(--font-body)',
            fontSize: 'var(--text-base)',
            color: 'var(--ink-2)',
            margin: 0,
          }}
        >
          Tidak ada pengguna yang cocok dengan filter ini.
        </p>
      )}

      {/* Table / card list */}
      {(isLoading || users.length > 0) && (
        <TabelPengguna
          users={users}
          isLoading={isLoading}
          onUserClick={handleUserClick}
        />
      )}

      {/* Load more */}
      {hasMore && !isLoading && (
        <div style={{ marginTop: 'var(--space-5)', textAlign: 'center' }}>
          <Button
            variant="secondary"
            onClick={loadMore}
            disabled={isLoadingMore}
            loading={isLoadingMore}
          >
            {isLoadingMore ? 'Memuat…' : 'Muat lebih banyak'}
          </Button>
        </div>
      )}
    </section>
  )
}
