/**
 * components/admin/TabelPengguna.tsx
 *
 * Requirements: 16.3–16.4
 *
 * Desktop (≥768px): table with columns — nama, email, peran, bergabung, jumlah cerita, status.
 * Mobile (<768px):  card list, one card per user.
 *
 * Both views use tokens only — no raw hex/px.
 */

'use client'

import Avatar from '@/components/ui/Avatar'
import Badge from '@/components/ui/Badge'
import Skeleton from '@/components/ui/Skeleton'
import type { AdminUser } from '@/types/api'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function userStatus(user: AdminUser): 'blocked' | 'active' {
  return user.active_sanction !== null ? 'blocked' : 'active'
}

// ─── Status badge ─────────────────────────────────────────────────────────────

interface StatusBadgeProps {
  status: 'blocked' | 'active'
}

function StatusBadge({ status }: StatusBadgeProps) {
  const label = status === 'blocked' ? 'Terblokir' : 'Aktif'
  const bg = status === 'blocked' ? 'var(--danger-tint)' : 'var(--tint-daun)'

  return (
    <span
      style={{
        display: 'inline-block',
        padding: '2px 8px',
        border: '2px solid var(--ink)',
        borderRadius: 'var(--radius-sm)',
        backgroundColor: bg,
        fontFamily: 'var(--font-body)',
        fontSize: 'var(--text-xs)',
        fontWeight: 600,
        color: 'var(--ink)',
        whiteSpace: 'nowrap',
      }}
    >
      {label}
    </span>
  )
}

// ─── Role badge ───────────────────────────────────────────────────────────────

interface RoleBadgeProps {
  role: 'user' | 'admin'
}

function RoleBadge({ role }: RoleBadgeProps) {
  return (
    <span
      style={{
        display: 'inline-block',
        padding: '2px 8px',
        border: '2px solid var(--ink)',
        borderRadius: 'var(--radius-sm)',
        backgroundColor: role === 'admin' ? 'var(--primary)' : 'var(--surface)',
        fontFamily: 'var(--font-body)',
        fontSize: 'var(--text-xs)',
        fontWeight: 600,
        color: 'var(--ink)',
        whiteSpace: 'nowrap',
      }}
    >
      {role === 'admin' ? 'Admin' : 'User'}
    </span>
  )
}

// ─── Skeleton rows ────────────────────────────────────────────────────────────

function SkeletonRows() {
  return (
    <>
      {Array.from({ length: 5 }).map((_, i) => (
        <tr key={i}>
          {Array.from({ length: 6 }).map((__, j) => (
            <td
              key={j}
              style={{
                padding: 'var(--space-3) var(--space-4)',
                borderBottom: '1px solid var(--ink)',
              }}
            >
              <Skeleton shape="rect" height={20} width={j === 0 ? 140 : 80} />
            </td>
          ))}
        </tr>
      ))}
    </>
  )
}

function SkeletonCards() {
  return (
    <>
      {Array.from({ length: 4 }).map((_, i) => (
        <div
          key={i}
          style={{
            border: '2px solid var(--ink)',
            borderRadius: 'var(--radius-md)',
            backgroundColor: 'var(--surface)',
            padding: 'var(--space-4)',
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-2)',
          }}
        >
          <Skeleton shape="rect" height={20} width={160} />
          <Skeleton shape="rect" height={16} width={200} />
          <Skeleton shape="rect" height={16} width={100} />
        </div>
      ))}
    </>
  )
}

// ─── Desktop table ────────────────────────────────────────────────────────────

interface TableProps {
  users: AdminUser[]
  isLoading: boolean
  onRowClick: (userId: string) => void
}

function DesktopTable({ users, isLoading, onRowClick }: TableProps) {
  const thStyle: React.CSSProperties = {
    padding: 'var(--space-3) var(--space-4)',
    textAlign: 'left',
    fontFamily: 'var(--font-body)',
    fontSize: 'var(--text-sm)',
    fontWeight: 600,
    color: 'var(--ink)',
    borderBottom: '2px solid var(--ink)',
    whiteSpace: 'nowrap',
  }

  return (
    <div style={{ overflowX: 'auto' }}>
      <table
        style={{
          width: '100%',
          borderCollapse: 'collapse',
          border: '2px solid var(--ink)',
          borderRadius: 'var(--radius-md)',
          backgroundColor: 'var(--surface)',
          boxShadow: 'var(--shadow-md)',
        }}
        aria-label="Daftar pengguna"
      >
        <thead>
          <tr style={{ backgroundColor: 'var(--sunken)' }}>
            <th style={thStyle}>Nama</th>
            <th style={thStyle}>Email</th>
            <th style={thStyle}>Peran</th>
            <th style={thStyle}>Bergabung</th>
            <th style={{ ...thStyle, textAlign: 'right' }}>Cerita</th>
            <th style={thStyle}>Status</th>
          </tr>
        </thead>
        <tbody>
          {isLoading ? (
            <SkeletonRows />
          ) : (
            users.map((user) => (
              <tr
                key={user.id}
                onClick={() => onRowClick(user.id)}
                style={{ cursor: 'pointer' }}
                onMouseEnter={(e) => {
                  ;(e.currentTarget as HTMLTableRowElement).style.backgroundColor =
                    'var(--link-tint)'
                }}
                onMouseLeave={(e) => {
                  ;(e.currentTarget as HTMLTableRowElement).style.backgroundColor = ''
                }}
              >
                {/* Nama */}
                <td
                  style={{
                    padding: 'var(--space-3) var(--space-4)',
                    borderBottom: '1px solid var(--ink)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                    <Avatar
                      userId={user.id}
                      displayName={user.display_name}
                      avatarUrl={user.avatar_url}
                      size={32}
                    />
                    <span
                      style={{
                        fontFamily: 'var(--font-body)',
                        fontSize: 'var(--text-sm)',
                        fontWeight: 500,
                        color: 'var(--ink)',
                      }}
                    >
                      {user.display_name}
                    </span>
                  </div>
                </td>

                {/* Email */}
                <td
                  style={{
                    padding: 'var(--space-3) var(--space-4)',
                    borderBottom: '1px solid var(--ink)',
                    fontFamily: 'var(--font-body)',
                    fontSize: 'var(--text-sm)',
                    color: 'var(--ink-2)',
                  }}
                >
                  {user.email}
                </td>

                {/* Peran */}
                <td
                  style={{
                    padding: 'var(--space-3) var(--space-4)',
                    borderBottom: '1px solid var(--ink)',
                  }}
                >
                  <RoleBadge role={user.role} />
                </td>

                {/* Bergabung */}
                <td
                  style={{
                    padding: 'var(--space-3) var(--space-4)',
                    borderBottom: '1px solid var(--ink)',
                    fontFamily: 'var(--font-body)',
                    fontSize: 'var(--text-sm)',
                    color: 'var(--ink-2)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {formatDate(user.created_at)}
                </td>

                {/* Jumlah cerita */}
                <td
                  style={{
                    padding: 'var(--space-3) var(--space-4)',
                    borderBottom: '1px solid var(--ink)',
                    fontFamily: 'var(--font-body)',
                    fontSize: 'var(--text-sm)',
                    color: 'var(--ink)',
                    textAlign: 'right',
                    fontWeight: 600,
                  }}
                >
                  {user.story_count}
                </td>

                {/* Status */}
                <td
                  style={{
                    padding: 'var(--space-3) var(--space-4)',
                    borderBottom: '1px solid var(--ink)',
                  }}
                >
                  <StatusBadge status={userStatus(user)} />
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}

// ─── Mobile card list ─────────────────────────────────────────────────────────

interface CardListProps {
  users: AdminUser[]
  isLoading: boolean
  onCardClick: (userId: string) => void
}

function MobileCardList({ users, isLoading, onCardClick }: CardListProps) {
  if (isLoading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
        <SkeletonCards />
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
      {users.map((user) => (
        <button
          key={user.id}
          onClick={() => onCardClick(user.id)}
          style={{
            display: 'block',
            width: '100%',
            textAlign: 'left',
            border: '2px solid var(--ink)',
            borderRadius: 'var(--radius-md)',
            backgroundColor: 'var(--surface)',
            boxShadow: 'var(--shadow-sm)',
            padding: 'var(--space-4)',
            cursor: 'pointer',
          }}
        >
          {/* Header: avatar + name + role */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--space-3)',
              marginBottom: 'var(--space-2)',
            }}
          >
            <Avatar
              userId={user.id}
              displayName={user.display_name}
              avatarUrl={user.avatar_url}
              size={48}
            />
            <div style={{ flex: 1, minWidth: 0 }}>
              <p
                style={{
                  margin: 0,
                  fontFamily: 'var(--font-body)',
                  fontSize: 'var(--text-base)',
                  fontWeight: 600,
                  color: 'var(--ink)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {user.display_name}
              </p>
              <p
                style={{
                  margin: 0,
                  fontFamily: 'var(--font-body)',
                  fontSize: 'var(--text-sm)',
                  color: 'var(--ink-2)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {user.email}
              </p>
            </div>
            <RoleBadge role={user.role} />
          </div>

          {/* Footer: joined + story count + status */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--space-3)',
              flexWrap: 'wrap',
            }}
          >
            <span
              style={{
                fontFamily: 'var(--font-body)',
                fontSize: 'var(--text-xs)',
                color: 'var(--ink-2)',
              }}
            >
              Bergabung {formatDate(user.created_at)}
            </span>
            <span
              style={{
                fontFamily: 'var(--font-body)',
                fontSize: 'var(--text-xs)',
                color: 'var(--ink-2)',
              }}
            >
              {user.story_count} cerita
            </span>
            <StatusBadge status={userStatus(user)} />
          </div>
        </button>
      ))}
    </div>
  )
}

// ─── Public component ─────────────────────────────────────────────────────────

export interface TabelPenggunaProps {
  users: AdminUser[]
  isLoading: boolean
  onUserClick: (userId: string) => void
}

export default function TabelPengguna({ users, isLoading, onUserClick }: TabelPenggunaProps) {
  return (
    <>
      {/* Desktop */}
      <div className="tabel-pengguna-desktop">
        <DesktopTable users={users} isLoading={isLoading} onRowClick={onUserClick} />
      </div>

      {/* Mobile */}
      <div className="tabel-pengguna-mobile">
        <MobileCardList users={users} isLoading={isLoading} onCardClick={onUserClick} />
      </div>

      <style>{`
        .tabel-pengguna-desktop { display: none; }
        .tabel-pengguna-mobile  { display: block; }
        @media (min-width: 768px) {
          .tabel-pengguna-desktop { display: block; }
          .tabel-pengguna-mobile  { display: none; }
        }
      `}</style>
    </>
  )
}
