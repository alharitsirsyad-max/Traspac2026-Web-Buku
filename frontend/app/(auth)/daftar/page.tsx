'use client'

/**
 * Halaman Daftar (/daftar) — Requirements 5.6–5.9
 *
 * - Form: nama tampilan, email, sandi (min 8; indikator kekuatan flat 4 segmen)
 * - POST /auth/register
 * - Sukses → layar "Cek emailmu" + tombol "Kirim ulang" dengan hitung mundur 60 detik
 * - Validasi sisi klien: email valid, sandi ≥8, nama 2–50 karakter
 */

import { useState, useEffect, type FormEvent } from 'react'
import Link from 'next/link'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Banner from '@/components/ui/Banner'
import { api, AppError } from '@/lib/api'

// ---------------------------------------------------------------------------
// Password strength
// ---------------------------------------------------------------------------

function getStrengthLevel(password: string): number {
  if (password.length === 0) return 0
  let score = 1
  if (password.length >= 8) score++
  if (/[A-Z]/.test(password) || /[0-9]/.test(password)) score++
  if (password.length >= 12 && /[^a-zA-Z0-9]/.test(password)) score++
  return Math.min(score, 4)
}

const STRENGTH_COLORS = ['var(--danger)', 'var(--warning, #f59e0b)', 'var(--primary)', 'var(--success, #22c55e)']
const STRENGTH_LABELS = ['', 'Lemah', 'Cukup', 'Kuat', 'Sangat kuat']

function PasswordStrength({ password }: { password: string }) {
  const level = getStrengthLevel(password)

  return (
    <div>
      <div
        style={{ display: 'flex', gap: 'var(--space-1)', marginTop: 'var(--space-2)' }}
        aria-hidden="true"
      >
        {[1, 2, 3, 4].map((seg) => (
          <div
            key={seg}
            data-testid="strength-segment"
            data-active={level >= seg ? 'true' : 'false'}
            style={{
              flex: 1,
              height: '4px',
              borderRadius: '2px',
              backgroundColor: level >= seg ? STRENGTH_COLORS[level - 1] : 'var(--sunken)',
              transition: 'background-color var(--dur-fast, 150ms)',
            }}
          />
        ))}
      </div>
      {password.length > 0 && (
        <span
          style={{
            fontSize: 'var(--text-xs)',
            color: 'var(--ink-3)',
            marginTop: 'var(--space-1)',
            display: 'block',
          }}
        >
          {STRENGTH_LABELS[level]}
        </span>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Countdown hook
// ---------------------------------------------------------------------------

function useCountdown(initialSeconds: number, active: boolean) {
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
// Validation
// ---------------------------------------------------------------------------

function validateEmail(email: string): string | null {
  if (!/.+@.+\..+/.test(email)) return 'Format email tidak valid.'
  return null
}

function validateName(name: string): string | null {
  if (name.length < 2) return 'Nama tampilan minimal 2 karakter.'
  if (name.length > 50) return 'Nama tampilan maksimal 50 karakter.'
  return null
}

function validatePassword(password: string): string | null {
  if (password.length < 8) return 'Kata sandi minimal 8 karakter.'
  return null
}

// ---------------------------------------------------------------------------
// Success screen
// ---------------------------------------------------------------------------

const RESEND_COOLDOWN = 60

function CekEmailScreen({
  email,
  onResend,
}: {
  email: string
  onResend: () => Promise<void>
}) {
  const [cooldownActive, setCooldownActive] = useState(true)
  const [isResending, setIsResending] = useState(false)

  const seconds = useCountdown(RESEND_COOLDOWN, cooldownActive)

  useEffect(() => {
    if (seconds === 0) setCooldownActive(false)
  }, [seconds])

  const handleResend = async () => {
    setIsResending(true)
    try {
      await onResend()
      setCooldownActive(true)
    } finally {
      setIsResending(false)
    }
  }

  return (
    <div
      style={{
        textAlign: 'center',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 'var(--space-4)',
      }}
    >
      <h1
        style={{
          fontFamily: 'var(--font-display)',
          fontSize: 'var(--text-2xl)',
          fontWeight: 800,
          color: 'var(--ink)',
        }}
      >
        Cek emailmu
      </h1>

      <p
        style={{
          fontFamily: 'var(--font-body)',
          fontSize: 'var(--text-base)',
          color: 'var(--ink-2)',
          maxWidth: '360px',
        }}
      >
        Kami sudah kirim link verifikasi ke <strong>{email}</strong>. Cek kotak masuk atau folder spam.
      </p>

      <Button
        variant="secondary"
        onClick={handleResend}
        disabled={cooldownActive}
        loading={isResending}
        disabledReason={cooldownActive ? `Tunggu ${seconds} detik sebelum kirim ulang` : undefined}
        style={{ minWidth: '200px' }}
      >
        {cooldownActive && seconds > 0
          ? `Kirim ulang (${seconds} detik)`
          : 'Kirim ulang'}
      </Button>

      <p
        style={{
          fontFamily: 'var(--font-body)',
          fontSize: 'var(--text-sm)',
          color: 'var(--ink-3)',
        }}
      >
        Sudah punya akun?{' '}
        <Link href="/masuk" style={{ color: 'var(--link)', fontWeight: 600 }}>
          Masuk
        </Link>
      </p>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Register form
// ---------------------------------------------------------------------------

type FieldErrors = {
  name?: string
  email?: string
  password?: string
}

type ApiErrorState =
  | { type: 'generic'; message: string }
  | null

export default function DaftarPage() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [apiError, setApiError] = useState<ApiErrorState>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)

  const isFormFilled = name.length > 0 && email.length > 0 && password.length > 0

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setApiError(null)

    // Client-side validation
    const errors: FieldErrors = {}
    const nameErr = validateName(name)
    if (nameErr) errors.name = nameErr
    const emailErr = validateEmail(email)
    if (emailErr) errors.email = emailErr
    const passwordErr = validatePassword(password)
    if (passwordErr) errors.password = passwordErr

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }

    setFieldErrors({})
    setIsSubmitting(true)

    try {
      await api.post('/auth/register', {
        display_name: name,
        email,
        password,
      })
      setIsSuccess(true)
    } catch (err) {
      if (err instanceof AppError && err.code === 'EMAIL_ALREADY_TAKEN') {
        setFieldErrors({ email: 'Email sudah digunakan. Coba yang lain.' })
      } else {
        const message =
          err instanceof AppError
            ? err.message
            : 'Ada yang tidak beres. Coba lagi sebentar lagi.'
        setApiError({ type: 'generic', message })
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleResend = async () => {
    await api.post('/auth/resend-verification', { email })
  }

  if (isSuccess) {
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
          <CekEmailScreen email={email} onResend={handleResend} />
        </div>
      </main>
    )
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
        }}
      >
        <h1
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 'var(--text-2xl)',
            fontWeight: 800,
            color: 'var(--ink)',
            marginBottom: 'var(--space-5)',
          }}
        >
          Daftar ke Buku
        </h1>

        {apiError && (
          <div style={{ marginBottom: 'var(--space-4)' }}>
            <Banner variant="error">{apiError.message}</Banner>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            <Input
              label="Nama tampilan"
              type="text"
              name="display_name"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              error={fieldErrors.name}
              required
            />

            <Input
              label="Email"
              type="email"
              name="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={fieldErrors.email}
              required
            />

            <div>
              <Input
                label="Kata sandi"
                type="password"
                name="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                error={fieldErrors.password}
                required
              />
              <PasswordStrength password={password} />
            </div>

            <Button
              type="submit"
              variant="primary"
              loading={isSubmitting}
              disabled={!isFormFilled}
              disabledReason="Isi semua field terlebih dahulu"
              style={{ width: '100%' }}
            >
              Daftar
            </Button>
          </div>
        </form>

        <p
          style={{
            marginTop: 'var(--space-4)',
            fontFamily: 'var(--font-body)',
            fontSize: 'var(--text-sm)',
            color: 'var(--ink-2)',
            textAlign: 'center',
          }}
        >
          Sudah punya akun?{' '}
          <Link href="/masuk" style={{ color: 'var(--link)', fontWeight: 600 }}>
            Masuk
          </Link>
        </p>
      </div>
    </main>
  )
}
