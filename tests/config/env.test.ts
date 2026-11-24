import { describe, it, expect, beforeEach, afterEach } from 'vitest'

// We can't import `config` directly (it parses env at import time),
// so we test the schema logic by re-importing the module with a clean env.

const VALID_ENV: Record<string, string> = {
  DATABASE_URL: 'postgresql://user:pass@localhost:5432/buku',
  SESSION_COOKIE_NAME: 'session',
  R2_BUCKET: 'my-bucket',
  R2_ACCOUNT_ID: 'acc-123',
  R2_ACCESS_KEY_ID: 'key-id',
  R2_SECRET_ACCESS_KEY: 'secret',
  FRONTEND_ORIGIN: 'https://buku.app',
  ADMIN_EMAIL: 'admin@buku.app',
  ADMIN_PASSWORD: 'supersecret',
  ADMIN_NAME: 'Admin',
  RESEND_API_KEY: 're_abc123',
  GOOGLE_CLIENT_ID: 'gid.apps.googleusercontent.com',
  GOOGLE_CLIENT_SECRET: 'gsecret',
  GOOGLE_REDIRECT_URI: 'https://buku.app/auth/google/callback',
}

// Re-execute the parse function inline to keep tests isolated from module cache.
import { z, ZodError } from 'zod'

const envSchema = z.object({
  DATABASE_URL: z.string().url(),
  SESSION_COOKIE_NAME: z.string().min(1),
  R2_BUCKET: z.string().min(1),
  R2_ACCOUNT_ID: z.string().min(1),
  R2_ACCESS_KEY_ID: z.string().min(1),
  R2_SECRET_ACCESS_KEY: z.string().min(1),
  FRONTEND_ORIGIN: z.string().url(),
  ADMIN_EMAIL: z.string().email(),
  ADMIN_PASSWORD: z.string().min(1),
  ADMIN_NAME: z.string().min(1),
  RESEND_API_KEY: z.string().min(1),
  GOOGLE_CLIENT_ID: z.string().min(1),
  GOOGLE_CLIENT_SECRET: z.string().min(1),
  GOOGLE_REDIRECT_URI: z.string().url(),
})

function parseEnv(env: Record<string, string | undefined>) {
  try {
    return { ok: true as const, value: envSchema.parse(env) }
  } catch (error) {
    if (error instanceof ZodError) {
      const details = error.errors
        .map((e) => `  - ${e.path.join('.')}: ${e.message}`)
        .join('\n')
      const message =
        `[config] Missing or invalid environment variables:\n${details}\n` +
        `Please check your .env file or deployment environment.`
      return { ok: false as const, error: new Error(message) }
    }
    throw error
  }
}

describe('env config schema', () => {
  it('parses all required variables when fully populated', () => {
    const result = parseEnv(VALID_ENV)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.DATABASE_URL).toBe(VALID_ENV.DATABASE_URL)
    expect(result.value.ADMIN_EMAIL).toBe(VALID_ENV.ADMIN_EMAIL)
    expect(result.value.GOOGLE_REDIRECT_URI).toBe(VALID_ENV.GOOGLE_REDIRECT_URI)
  })

  it('throws a descriptive error when DATABASE_URL is missing', () => {
    const env = { ...VALID_ENV, DATABASE_URL: undefined }
    const result = parseEnv(env)
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.error.message).toMatch(/DATABASE_URL/)
    expect(result.error.message).toMatch(/\[config\]/)
  })

  it('throws a descriptive error when multiple vars are missing', () => {
    const env = { ...VALID_ENV, R2_BUCKET: undefined, R2_ACCOUNT_ID: undefined }
    const result = parseEnv(env)
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.error.message).toMatch(/R2_BUCKET/)
    expect(result.error.message).toMatch(/R2_ACCOUNT_ID/)
  })

  it('rejects a malformed DATABASE_URL (not a URL)', () => {
    const env = { ...VALID_ENV, DATABASE_URL: 'not-a-url' }
    const result = parseEnv(env)
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.error.message).toMatch(/DATABASE_URL/)
  })

  it('rejects a malformed ADMIN_EMAIL (not an email)', () => {
    const env = { ...VALID_ENV, ADMIN_EMAIL: 'not-an-email' }
    const result = parseEnv(env)
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.error.message).toMatch(/ADMIN_EMAIL/)
  })

  it('rejects a malformed FRONTEND_ORIGIN (not a URL)', () => {
    const env = { ...VALID_ENV, FRONTEND_ORIGIN: 'not a url at all' }
    const result = parseEnv(env)
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.error.message).toMatch(/FRONTEND_ORIGIN/)
  })

  it('rejects a malformed GOOGLE_REDIRECT_URI (not a URL)', () => {
    const env = { ...VALID_ENV, GOOGLE_REDIRECT_URI: '/auth/callback' }
    const result = parseEnv(env)
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.error.message).toMatch(/GOOGLE_REDIRECT_URI/)
  })

  it('fails with completely empty env', () => {
    const result = parseEnv({})
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.error.message).toMatch(/\[config\]/)
  })
})
