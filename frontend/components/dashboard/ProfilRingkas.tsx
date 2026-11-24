'use client'

import { useState } from 'react'
import Avatar from '@/components/ui/Avatar'
import Button from '@/components/ui/Button'
import ModalUbahProfil from '@/components/dashboard/ModalUbahProfil'
import type { Me } from '@/types/api'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface ProfilRingkasProps {
  me: Me
  /** Called after a successful profile save so the parent can refresh data. */
  onProfileUpdated: () => void
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function ProfilRingkas({ me, onProfileUpdated }: ProfilRingkasProps) {
  const [modalOpen, setModalOpen] = useState(false)

  function handleSaved() {
    setModalOpen(false)
    onProfileUpdated()
  }

  return (
    <>
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          gap: 'var(--space-5)',
        }}
      >
        <Avatar
          src={me.avatar_url}
          name={me.display_name}
          userId={me.id}
          size={96}
        />

        <div style={{ flex: 1, minWidth: 0 }}>
          <p
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 'var(--text-2xl)',
              fontWeight: 700,
              color: 'var(--ink)',
              margin: 0,
              lineHeight: 1.2,
              wordBreak: 'break-word',
            }}
          >
            {me.display_name}
          </p>

          {me.bio && (
            <p
              style={{
                fontSize: 'var(--text-sm)',
                color: 'var(--ink-2)',
                margin: 'var(--space-2) 0 0',
                lineHeight: 1.5,
                wordBreak: 'break-word',
              }}
            >
              {me.bio}
            </p>
          )}

          <div style={{ marginTop: 'var(--space-4)' }}>
            <Button
              variant="secondary"
              onClick={() => setModalOpen(true)}
            >
              Ubah profil
            </Button>
          </div>
        </div>
      </div>

      <ModalUbahProfil
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        initialName={me.display_name}
        initialBio={me.bio}
        currentAvatarUrl={me.avatar_url}
        userId={me.id}
        onSaved={handleSaved}
      />
    </>
  )
}

export type { ProfilRingkasProps }
