'use client'

/**
 * Halaman Masuk (/masuk) — Requirements 5.1–5.6
 *
 * - Kartu di tengah, border 2px ink, shadow-md
 * - Tombol "Lanjut dengan Google" (secondary, ikon Google SVG)
 * - Form email + sandi → POST /auth/login
 * - Error generik: "Email atau kata sandi tidak cocok."
 * - Error EMAIL_NOT_VERIFIED: pesan + tombol kirim ulang
 * - Tautan ke /daftar
 * - MascotSlot mascot-login (hidden mobile)
 */

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Banner from '@/components/ui/Banner'
import MascotSlot from '@/components/ui/MascotSlot'
import { api, AppError } from '@/lib/api'
import { redirectAfterLogin } from '@/lib/auth'

// ---------------------------------------------------------------------------
// Google SVG icon (official multi-color G)
// ---------------------------------------------------------------------------

function GoogleIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 18 18"
      aria-hidden="true"
      focusable="false"
    >
      <path
        fill="#4285F4"
        d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.875 2.684-6.615z"
      />
      <path
        fill="#34A853"
        d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.258c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z"
      />
      <path
        fill="#FBBC05"
        d="M3.964 10.707A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.707V4.961H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.039l3.007-2.332z"
      />
      <path
        fill="#EA4335"
        d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.961L3.964 7.293C4.672 5.166 6.656 3.58 9 3.58z"
      />
    </svg>
  )
}

// ---------------------------------------------------------------------------
// Divider
// ---------------------------------------------------------------------------

function Divider() {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 'var(--space-3)',
        margin: 'var(--space-4) 0',
      }}
    >
      <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--line)' }} />
      <span
        style={{
          fontFamily: 'var(--font-body)',
          fontSize: 'var(--text-sm)',
          color: 'var(--ink-3)',
          whiteSpace: 'nowrap',
        }}
      >
        atau
      </span>
      <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--line)' }} />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

type ErrorState =
  | { type: 'generic' }
  | { type: 'unverified' }
  | { type: 'resend_success' }
  | null

export default function MasukPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isResending, setIsResending] = useState(false)
  const [errorState, setErrorState] = useState<ErrorState>(null)

  const apiBase =
    process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:3000/api/v1'

  // --- Google OAuth ----------------------------------------------------
  const handleGoogleLogin = () => {
    window.location.href = `${apiBase}/auth/google`
  }

  // --- Email/password login -------------------------------------------
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setErrorState(null)
    setIsSubmitting(true)

    try {
      await api.post('/auth/login', { email, password })
      redirectAfterLogin()
    } catch (err) {
      if (err instanceof AppError && err.code === 'EMAIL_NOT_VERIFIED') {
        setErrorState({ type: 'unverified' })
      } else {
        setErrorState({ type: 'generic' })
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  // --- Resend verification email --------------------------------------
  const handleResendVerification = async () => {
    setIsResending(true)
    try {
      await api.post('/auth/resend-verification', { email })
      setErrorState({ type: 'resend_success' })
    } catch {
      // keep showing unverified error — user can try again
    } finally {
      setIsResending(false)
    }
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
      {/* Two-column layout: card + mascot */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 'var(--space-8)',
          width: '100%',
          maxWidth: '800px',
        }}
      >
        {/* Login card */}
        <div
          style={{
            flex: 1,
            backgroundColor: 'var(--surface)',
            border: 'var(--border)',
            borderRadius: 'var(--radius-md)',
            boxShadow: 'var(--shadow-md)',
            padding: 'var(--space-6)',
            width: '100%',
            maxWidth: '480px',
          }}
        >
          {/* Heading */}
          <h1
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 'var(--text-2xl)',
              fontWeight: 800,
              color: 'var(--ink)',
              marginBottom: 'var(--space-5)',
            }}
          >
            Masuk ke Buku
          </h1>

          {/* Error banners */}
          {errorState?.type === 'generic' && (
            <div style={{ marginBottom: 'var(--space-4)' }}>
              <Banner variant="error">
                Email atau kata sandi tidak cocok.
              </Banner>
            </div>
          )}

          {errorState?.type === 'unverified' && (
            <div style={{ marginBottom: 'var(--space-4)' }}>
              <Banner
                variant="warning"
                action={
                  <Button
                    variant="secondary"
                    loading={isResending}
                    onClick={handleResendVerification}
                    style={{ height: '32px', padding: '0 var(--space-3)', fontSize: 'var(--text-sm)' }}
                  >
                    Kirim ulang email verifikasi
                  </Button>
                }
              >
                Emailmu belum diverifikasi.
              </Banner>
            </div>
          )}

          {errorState?.type === 'resend_success' && (
            <div style={{ marginBottom: 'var(--space-4)' }}>
              <Banner variant="success">
                Email verifikasi sudah dikirim. Cek kotak masukmu.
              </Banner>
            </div>
          )}

          {/* Google login */}
          <Button
            variant="secondary"
            onClick={handleGoogleLogin}
            style={{ width: '100%' }}
          >
            <GoogleIcon />
            Lanjut dengan Google
          </Button>

          <Divider />

          {/* Email + password form */}
          <form onSubmit={handleSubmit} noValidate>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
              <Input
                label="Email"
                type="email"
                name="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <Input
                label="Kata sandi"
                type="password"
                name="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <Button
                type="submit"
                variant="primary"
                loading={isSubmitting}
                disabled={!email || !password}
                style={{ width: '100%' }}
              >
                Masuk
              </Button>
            </div>
          </form>

          {/* Link to register */}
          <p
            style={{
              marginTop: 'var(--space-4)',
              fontFamily: 'var(--font-body)',
              fontSize: 'var(--text-sm)',
              color: 'var(--ink-2)',
              textAlign: 'center',
            }}
          >
            Belum punya akun?{' '}
            <Link
              href="/daftar"
              style={{ color: 'var(--link)', fontWeight: 600 }}
            >
              Daftar
            </Link>
          </p>
        </div>

        {/* Mascot — hidden on mobile via CSS class */}
        <MascotSlot name="mascot-login" />
      </div>
    </main>
  )
}
