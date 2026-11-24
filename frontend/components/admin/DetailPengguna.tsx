'use client'

/**
 * components/admin/DetailPengguna.tsx
 *
 * Requirements: 16.4–16.7
 * - Profil + daftar cerita + riwayat sanksi
 * - Tombol "Blokir pengguna" (tersembunyi jika target = diri sendiri atau admin)
 * - Sanksi aktif → tombol "Batalkan sanksi" → DELETE /admin/sanctions/:id
 */

import { useState } from 'react'
import Avatar from '@/components/ui/Avatar'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Skeleton from '@/components/ui/Skeleton'
import type { AdminUserDetail, Sanction, Story } from '@/types/api'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function isSanctionActive(sanction: Sanction): boolean {
  if (sanction.revoked_at) return false
  const now = Date.now()
  const effective = new Date(sanction.effective_at).getTime()
  const expires = sanction.expires_at ? new Date(sanction.expires_at).getTime() : Infinity
  return effective <= now && now < expires
}

function isSanctionPending(sanction: Sanction): boolean {
  if (sanction.revoked_at) return false
  const now = Date.now()
  const effective = new Date(sanction.effective_at).getTime()
  return now < effective
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

export function DetailPenggunaSkeleton(): React.ReactElement {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
      <div style={{ display: 'flex', gap: 'var(--space-4)', alignItems: 'center' }}>
        <Skeleton width={96} height={96} style={{ borderRadius: 'var(--radius-round)' }} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', flex: 1 }}>
          <Skeleton width="40%" height={24} />
          <Skeleton width="60%" height={16} />
          <Skeleton width="30%" height={16} />
        </div>
      </div>
      <Skeleton width="100%" height={120} />
      <Skeleton width="100%" height={80} />
    </div>
  )
}

// ─── Profil section ───────────────────────────────────────────────────────────

interface ProfilSectionProps {
  user: AdminUserDetail
  isSelf: boolean
  onBlockClick: () => void
}

function ProfilSection({ user, isSelf, onBlockClick }: ProfilSectionProps): React.ReactElement {
  const canBlock = !isSelf && user.role !== 'admin'

  return (
    <section
      aria-labelledby="detail-profil-heading"
      style={{
        border: '2px solid var(--ink)',
        borderRadius: 'var(--radius-md)',
        backgroundColor: 'var(--surface)',
        boxShadow: 'var(--shadow-md)',
        padding: 'var(--space-5)',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 'var(--space-4)',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
        }}
      >
        {/* Avatar + info */}
        <div style={{ display: 'flex', gap: 'var(--space-4)', alignItems: 'center' }}>
          <Avatar
            src={user.avatar_url}
            name={user.display_name}
            userId={user.id}
            size={96}
          />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
            <h1
              id="detail-profil-heading"
              style={{
                fontFamily: 'var(--font-heading)',
                fontSize: 'var(--text-2xl)',
                fontWeight: 700,
                color: 'var(--ink)',
                margin: 0,
              }}
            >
              {user.display_name}
            </h1>
            <p
              style={{
                fontFamily: 'var(--font-body)',
                fontSize: 'var(--text-sm)',
                color: 'var(--ink-2)',
                margin: 0,
              }}
            >
              {user.email}
            </p>
            <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
              <span
                style={{
                  fontFamily: 'var(--font-body)',
                  fontSize: 'var(--text-sm)',
                  color: 'var(--ink-2)',
                }}
              >
                Bergabung {formatDate(user.created_at)}
              </span>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  padding: '2px 8px',
                  border: '2px solid var(--ink)',
                  borderRadius: 'var(--radius-pill)',
                  fontFamily: 'var(--font-body)',
                  fontSize: 'var(--text-sm)',
                  fontWeight: 600,
                  backgroundColor: user.role === 'admin' ? 'var(--primary)' : 'var(--surface)',
                  color: 'var(--ink)',
                }}
              >
                {user.role === 'admin' ? 'Admin' : 'User'}
              </span>
            </div>
            {user.bio && (
              <p
                style={{
                  fontFamily: 'var(--font-body)',
                  fontSize: 'var(--text-sm)',
                  color: 'var(--ink)',
                  margin: 0,
                  maxWidth: 400,
                }}
              >
                {user.bio}
              </p>
            )}
          </div>
        </div>

        {/* Block button */}
        {canBlock && (
          <Button variant="danger" onClick={onBlockClick}>
            Blokir pengguna
          </Button>
        )}
      </div>

      {/* Stats row */}
      <div
        style={{
          display: 'flex',
          gap: 'var(--space-6)',
          marginTop: 'var(--space-4)',
          paddingTop: 'var(--space-4)',
          borderTop: '2px solid var(--ink)',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <p
            style={{
              fontFamily: 'var(--font-heading)',
              fontSize: 'var(--text-2xl)',
              fontWeight: 700,
              margin: 0,
              color: 'var(--ink)',
            }}
          >
            {user.story_count}
          </p>
          <p
            style={{
              fontFamily: 'var(--font-body)',
              fontSize: 'var(--text-sm)',
              color: 'var(--ink-2)',
              margin: 0,
            }}
          >
            cerita diunggah
          </p>
        </div>
      </div>
    </section>
  )
}

// ─── Sanction badge helper ────────────────────────────────────────────────────

interface SanctionStatusChipProps {
  sanction: Sanction
}

function SanctionStatusChip({ sanction }: SanctionStatusChipProps): React.ReactElement {
  if (sanction.revoked_at) {
    return (
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          padding: '2px 8px',
          border: '2px solid var(--ink)',
          borderRadius: 'var(--radius-pill)',
          fontFamily: 'var(--font-body)',
          fontSize: 'var(--text-sm)',
          fontWeight: 600,
          backgroundColor: 'var(--sunken)',
          color: 'var(--ink-2)',
        }}
      >
        Dibatalkan
      </span>
    )
  }
  if (isSanctionPending(sanction)) {
    return (
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          padding: '2px 8px',
          border: '2px solid var(--ink)',
          borderRadius: 'var(--radius-pill)',
          fontFamily: 'var(--font-body)',
          fontSize: 'var(--text-sm)',
          fontWeight: 600,
          backgroundColor: 'var(--warning-tint)',
          color: 'var(--warning)',
        }}
      >
        Menunggu
      </span>
    )
  }
  if (isSanctionActive(sanction)) {
    return (
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          padding: '2px 8px',
          border: '2px solid var(--ink)',
          borderRadius: 'var(--radius-pill)',
          fontFamily: 'var(--font-body)',
          fontSize: 'var(--text-sm)',
          fontWeight: 600,
          backgroundColor: 'var(--danger-tint)',
          color: 'var(--danger)',
        }}
      >
        Aktif
      </span>
    )
  }
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '2px 8px',
        border: '2px solid var(--ink)',
        borderRadius: 'var(--radius-pill)',
        fontFamily: 'var(--font-body)',
        fontSize: 'var(--text-sm)',
        fontWeight: 600,
        backgroundColor: 'var(--success-tint)',
        color: 'var(--success)',
      }}
    >
      Selesai
    </span>
  )
}

// ─── Riwayat Sanksi section ───────────────────────────────────────────────────

interface RiwayatSanksiProps {
  sanctions: Sanction[]
  onRevoke: (sanctionId: string) => Promise<void>
}

function RiwayatSanksi({ sanctions, onRevoke }: RiwayatSanksiProps): React.ReactElement {
  const [revokingId, setRevokingId] = useState<string | null>(null)
  const [confirmId, setConfirmId] = useState<string | null>(null)

  async function handleRevoke(id: string): Promise<void> {
    setRevokingId(id)
    try {
      await onRevoke(id)
    } finally {
      setRevokingId(null)
      setConfirmId(null)
    }
  }

  return (
    <section aria-labelledby="sanksi-heading">
      <h2
        id="sanksi-heading"
        style={{
          fontFamily: 'var(--font-heading)',
          fontSize: 'var(--text-xl)',
          fontWeight: 700,
          color: 'var(--ink)',
          margin: '0 0 var(--space-3) 0',
        }}
      >
        Riwayat sanksi
      </h2>

      {sanctions.length === 0 ? (
        <p
          style={{
            fontFamily: 'var(--font-body)',
            fontSize: 'var(--text-sm)',
            color: 'var(--ink-2)',
            margin: 0,
          }}
        >
          Belum ada sanksi.
        </p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
          {sanctions.map((s) => {
            const active = isSanctionActive(s) || isSanctionPending(s)
            const isRevoking = revokingId === s.id
            const isConfirming = confirmId === s.id

            return (
              <div
                key={s.id}
                style={{
                  border: '2px solid var(--ink)',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: active ? 'var(--danger-tint)' : 'var(--surface)',
                  padding: 'var(--space-4)',
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 'var(--space-3)',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                }}
              >
                {/* Info */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
                  <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center' }}>
                    <SanctionStatusChip sanction={s} />
                    <span
                      style={{
                        fontFamily: 'var(--font-body)',
                        fontSize: 'var(--text-sm)',
                        fontWeight: 600,
                        color: 'var(--ink)',
                      }}
                    >
                      {s.type === 'permanent' ? 'Permanen' : 'Sementara'}
                    </span>
                  </div>
                  <p
                    style={{
                      fontFamily: 'var(--font-body)',
                      fontSize: 'var(--text-sm)',
                      color: 'var(--ink)',
                      margin: 0,
                    }}
                  >
                    {s.reason}
                  </p>
                  <p
                    style={{
                      fontFamily: 'var(--font-body)',
                      fontSize: 'var(--text-xs)',
                      color: 'var(--ink-2)',
                      margin: 0,
                    }}
                  >
                    Berlaku: {formatDateTime(s.effective_at)}
                    {s.expires_at && ` — Berakhir: ${formatDateTime(s.expires_at)}`}
                    {!s.expires_at && s.type === 'permanent' && ' — Permanen'}
                  </p>
                  {s.revoked_at && (
                    <p
                      style={{
                        fontFamily: 'var(--font-body)',
                        fontSize: 'var(--text-xs)',
                        color: 'var(--ink-2)',
                        margin: 0,
                      }}
                    >
                      Dibatalkan: {formatDateTime(s.revoked_at)}
                    </p>
                  )}
                </div>

                {/* Revoke button — only for active/pending sanctions */}
                {active && !s.revoked_at && (
                  <div>
                    {isConfirming ? (
                      <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                        <Button
                          variant="ghost"
                          onClick={() => setConfirmId(null)}
                          disabled={isRevoking}
                        >
                          Batal
                        </Button>
                        <Button
                          variant="danger"
                          onClick={() => handleRevoke(s.id)}
                          loading={isRevoking}
                          disabled={isRevoking}
                        >
                          Ya, batalkan
                        </Button>
                      </div>
                    ) : (
                      <Button
                        variant="secondary"
                        onClick={() => setConfirmId(s.id)}
                      >
                        Batalkan sanksi
                      </Button>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}

// ─── Daftar Cerita section ────────────────────────────────────────────────────

interface DaftarCeritaProps {
  stories: Story[]
}

function DaftarCerita({ stories }: DaftarCeritaProps): React.ReactElement {
  return (
    <section aria-labelledby="cerita-heading">
      <h2
        id="cerita-heading"
        style={{
          fontFamily: 'var(--font-heading)',
          fontSize: 'var(--text-xl)',
          fontWeight: 700,
          color: 'var(--ink)',
          margin: '0 0 var(--space-3) 0',
        }}
      >
        Cerita ({stories.length})
      </h2>

      {stories.length === 0 ? (
        <p
          style={{
            fontFamily: 'var(--font-body)',
            fontSize: 'var(--text-sm)',
            color: 'var(--ink-2)',
            margin: 0,
          }}
        >
          Pengguna ini belum mengunggah cerita.
        </p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
          {stories.map((story) => (
            <div
              key={story.id}
              style={{
                border: '2px solid var(--ink)',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: 'var(--surface)',
                padding: 'var(--space-3) var(--space-4)',
                display: 'flex',
                flexWrap: 'wrap',
                gap: 'var(--space-3)',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <a
                  href={`/cerita/${story.public_id}`}
                  style={{
                    fontFamily: 'var(--font-body)',
                    fontSize: 'var(--text-sm)',
                    fontWeight: 600,
                    color: 'var(--link)',
                    textDecoration: 'none',
                  }}
                >
                  {story.title}
                </a>
                <span
                  style={{
                    fontFamily: 'var(--font-body)',
                    fontSize: 'var(--text-xs)',
                    color: 'var(--ink-2)',
                  }}
                >
                  {formatDate(story.created_at)}
                </span>
              </div>
              <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center' }}>
                <Badge variant="age" value={story.age_rating.label as '13+' | '17+' | '21+' | 'Semua Umur'} />
                {story.status !== 'active' && (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      padding: '2px 8px',
                      border: '2px solid var(--ink)',
                      borderRadius: 'var(--radius-pill)',
                      fontFamily: 'var(--font-body)',
                      fontSize: 'var(--text-xs)',
                      fontWeight: 600,
                      backgroundColor: story.status === 'hidden' ? 'var(--warning-tint)' : 'var(--danger-tint)',
                      color: story.status === 'hidden' ? 'var(--warning)' : 'var(--danger)',
                    }}
                  >
                    {story.status === 'hidden' ? 'Disembunyikan' : 'Dihapus'}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

// ─── Main export ──────────────────────────────────────────────────────────────

export interface DetailPenggunaProps {
  user: AdminUserDetail
  /** ID of the currently logged-in admin — used to hide the block button */
  currentAdminId: string
  onBlockClick: () => void
  onRevokeSanction: (sanctionId: string) => Promise<void>
}

export function DetailPengguna({
  user,
  currentAdminId,
  onBlockClick,
  onRevokeSanction,
}: DetailPenggunaProps): React.ReactElement {
  const isSelf = user.id === currentAdminId

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
      <ProfilSection user={user} isSelf={isSelf} onBlockClick={onBlockClick} />
      <RiwayatSanksi sanctions={user.sanctions ?? []} onRevoke={onRevokeSanction} />
      <DaftarCerita stories={user.stories ?? []} />
    </div>
  )
}

export default DetailPengguna
