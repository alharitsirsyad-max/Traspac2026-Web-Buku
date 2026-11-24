'use client'

/**
 * Halaman Verifikasi Email (/verifikasi-email) — Requirements 5.10–5.11
 *
 * - Baca token dari query param ?token=...
 * - POST /auth/verify-email dengan token
 * - Sukses: "Email berhasil diverifikasi" + tombol "Masuk sekarang" → /masuk
 * - Gagal/kedaluwarsa: "Verifikasi gagal" + tombol "Kirim ulang verifikasi" (60 detik cooldown)
 * - Tidak ada token: pesan error "Token verifikasi tidak ditemukan"
 * - Wrapped dalam Suspense boundary (Next.js 14 + useSearchParams)
 */

import { useState, useEffect, Suspense } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import Button from '@/components/ui/Button'
import MascotSlot from '@/components/ui/MascotSlot'
import { api, AppError } from '@/lib/api'

// ---------------------------------------------------------------------------
// Countdown hook — reused from daftar pattern
// ---------------------------------------------------------------------------

function useCountdown(initialSeconds: number, active: boolean): number {
  const [seconds, setSeconds] = useState(initialSeconds)

  useEffect(() => {
    if (!active) return
    setSeconds(initialSeconds)
    const id = setInterval(() => {
      setSeconds((s) => {
        if (s <= 1) {
          clearInterval(id)
          return 0
        }
        return s - 1
      })
    }, 1000)
    return () => clearInterval(id)
  }, [active, initialSeconds])

  return seconds
}

// ---------------------------------------------------------------------------
// Verification states (discriminated union)
// ---------------------------------------------------------------------------

type VerifyState =
  | { status: 'loading' }
  | { status: 'success' }
  | { status: 'error'; message: string; canResend: boolean }
  | { status: 'no_token' }

// ---------------------------------------------------------------------------
// Content shown when verification succeeds
// ---------------------------------------------------------------------------

function SuccessContent() {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
        gap: 'var(--space-4)',
      }}
    >
      <MascotSlot name="mascot-success" />

      <div>
        <h1
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 'var(--text-2xl)',
            fontWeight: 800,
            color: 'var(--ink)',
            marginBottom: 'var(--space-2)',
          }}
        >
          Email berhasil diverifikasi
        </h1>
        <p
          style={{
            fontFamily: 'var(--font-body)',
            fontSize: 'var(--text-base)',
            color: 'var(--ink-2)',
          }}
        >
          Akunmu sudah aktif. Kamu bisa masuk sekarang.
        </p>
      </div>

      <Link href="/masuk">
        <Button variant="primary" style={{ minWidth: '180px' }}>
          Masuk sekarang
        </Button>
      </Link>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Content shown when verification fails / token missing
// ---------------------------------------------------------------------------

interface ErrorContentProps {
  message: string
  canResend: boolean
  email?: string
}

const RESEND_COOLDOWN = 60

function ErrorContent({ message, canResend, email }: ErrorContentProps) {
  const [cooldownActive, setCooldownActive] = useState(false)
  const [isResending, setIsResending] = useState(false)
  const [resendDone, setResendDone] = useState(false)

  const seconds = useCountdown(RESEND_COOLDOWN, cooldownActive)

  useEffect(() => {
    if (seconds === 0) setCooldownActive(false)
  }, [seconds])

  const handleResend = async () => {
    if (!email) return
    setIsResending(true)
    try {
      await api.post('/auth/resend-verification', { email })
      setResendDone(true)
      setCooldownActive(true)
    } catch {
      // keep showing error — user can try again
    } finally {
      setIsResending(false)
    }
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
        gap: 'var(--space-4)',
      }}
    >
      <div>
        <h1
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 'var(--text-2xl)',
            fontWeight: 800,
            color: 'var(--ink)',
            marginBottom: 'var(--space-2)',
          }}
        >
          Verifikasi gagal
        </h1>
        <p
          style={{
            fontFamily: 'var(--font-body)',
            fontSize: 'var(--text-base)',
            color: 'var(--ink-2)',
          }}
        >
          {message}
        </p>
      </div>

      {resendDone && (
        <p
          style={{
            fontFamily: 'var(--font-body)',
            fontSize: 'var(--text-sm)',
            color: 'var(--ink-2)',
          }}
          role="status"
        >
          Email verifikasi sudah dikirim. Cek kotak masukmu.
        </p>
      )}

      {canResend && (
        <Button
          variant="secondary"
          onClick={handleResend}
          disabled={cooldownActive || !email}
          loading={isResending}
          disabledReason={cooldownActive ? `Tunggu ${seconds} detik sebelum kirim ulang` : undefined}
          style={{ minWidth: '220px' }}
        >
          {cooldownActive && seconds > 0
            ? `Kirim ulang (${seconds} detik)`
            : 'Kirim ulang verifikasi'}
        </Button>
      )}

      <p
        style={{
          fontFamily: 'var(--font-body)',
          fontSize: 'var(--text-sm)',
          color: 'var(--ink-3)',
        }}
      >
        Sudah berhasil verifikasi?{' '}
        <Link href="/masuk" style={{ color: 'var(--link)', fontWeight: 600 }}>
          Masuk
        </Link>
      </p>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Inner component — uses useSearchParams (must be inside Suspense)
// ---------------------------------------------------------------------------

function VerifikasiEmailInner() {
  const searchParams = useSearchParams()
  const token = searchParams.get('token')
  const email = searchParams.get('email') ?? undefined

  const [state, setState] = useState<VerifyState>(
    token ? { status: 'loading' } : { status: 'no_token' }
  )

  useEffect(() => {
    if (!token) {
      setState({ status: 'no_token' })
      return
    }

    let cancelled = false

    api
      .post('/auth/verify-email', { token })
      .then(() => {
        if (!cancelled) setState({ status: 'success' })
      })
      .catch((err: unknown) => {
        if (cancelled) return
        const isExpiredOrInvalid =
          err instanceof AppError &&
          (err.code === 'TOKEN_EXPIRED' || err.code === 'TOKEN_INVALID' || err.code === 'INVALID_TOKEN')
        const message =
          err instanceof AppError
            ? err.message
            : 'Token verifikasi tidak valid atau sudah kedaluwarsa.'
        setState({
          status: 'error',
          message,
          canResend: isExpiredOrInvalid,
        })
      })

    return () => {
      cancelled = true
    }
  }, [token])

  // --- Loading skeleton -----------------------------------------------
  if (state.status === 'loading') {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 'var(--space-4)',
        }}
      >
        <div
          aria-label="Memverifikasi email…"
          role="status"
          style={{
            width: '100%',
            maxWidth: '300px',
          }}
        >
          <div
            style={{
              height: '24px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--sunken)',
              marginBottom: 'var(--space-3)',
            }}
          />
          <div
            style={{
              height: '16px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--sunken)',
              marginBottom: 'var(--space-3)',
            }}
          />
          <div
            style={{
              height: '44px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--sunken)',
            }}
          />
        </div>
        <p
          style={{
            fontFamily: 'var(--font-body)',
            fontSize: 'var(--text-sm)',
            color: 'var(--ink-3)',
          }}
        >
          Memverifikasi email…
        </p>
      </div>
    )
  }

  // --- No token -------------------------------------------------------
  if (state.status === 'no_token') {
    return (
      <ErrorContent
        message="Token verifikasi tidak ditemukan. Pastikan kamu membuka link dari email."
        canResend={false}
        email={email}
      />
    )
  }

  // --- Error ----------------------------------------------------------
  if (state.status === 'error') {
    return (
      <ErrorContent
        message={state.message}
        canResend={state.canResend}
        email={email}
      />
    )
  }

  // --- Success --------------------------------------------------------
  return <SuccessContent />
}

// ---------------------------------------------------------------------------
// Exported page — wraps inner component in Suspense (Next.js 14 requirement)
// ---------------------------------------------------------------------------

export default function VerifikasiEmailPage() {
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
          padding: 'var(--space-8)',
          width: '100%',
          maxWidth: '480px',
        }}
      >
        <Suspense
          fallback={
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 'var(--space-4)',
              }}
            >
              <div
                style={{
                  height: '24px',
                  width: '100%',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'var(--sunken)',
                }}
              />
              <div
                style={{
                  height: '16px',
                  width: '80%',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'var(--sunken)',
                }}
              />
            </div>
          }
        >
          <VerifikasiEmailInner />
        </Suspense>
      </div>
    </main>
  )
}
