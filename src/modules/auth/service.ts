/**
 * Auth service — business logic for registration, email verification,
 * login, and logout.
 *
 * Uses dependency injection for pg-boss so the worker instance created in
 * server.ts can be passed in.
 *
 * Requirements: 1.1–1.8, 2.1–2.6, 4.1, 4.2
 */

import crypto from 'node:crypto'
import * as argon2 from 'argon2'
import type { PgBoss } from 'pg-boss'
import { AppError, ERROR_CODES } from '../../lib/errors.js'
import { SESSION_TTL_DAYS } from '../../config/constants.js'
import {
  findUserByEmail,
  createUser,
  createSession,
  deleteSession,
  findVerificationToken,
  createVerificationToken,
  markTokenUsed,
  markEmailVerified,
  findActiveSanction,
} from './repository.js'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function sha256hex(data: string): string {
  return crypto.createHash('sha256').update(data).digest('hex')
}

function addDays(date: Date, days: number): Date {
  const result = new Date(date)
  result.setDate(result.getDate() + days)
  return result
}

// ---------------------------------------------------------------------------
// Factory — creates auth service methods with a bound pg-boss instance
// ---------------------------------------------------------------------------

export interface AuthService {
  register(input: {
    email: string
    password: string
    display_name: string
  }): Promise<void>

  verifyEmail(token: string): Promise<void>

  resendVerification(email: string): Promise<void>

  loginWithEmail(
    input: { email: string; password: string },
    userAgent?: string,
  ): Promise<string>

  logout(sessionId: string): Promise<void>
}

export function createAuthService(boss: PgBoss): AuthService {
  // -------------------------------------------------------------------------
  // register
  // -------------------------------------------------------------------------
  async function register(input: {
    email: string
    password: string
    display_name: string
  }): Promise<void> {
    const existing = await findUserByEmail(input.email)
    if (existing) {
      throw new AppError({
        ...ERROR_CODES.INVALID_INPUT,
        message: 'Email already in use',
      })
    }

    const passwordHash = await argon2.hash(input.password, {
      type: argon2.argon2id,
    })

    const user = await createUser({
      email: input.email,
      passwordHash,
      displayName: input.display_name,
      emailVerifiedAt: null,
    })

    const rawToken = crypto.randomBytes(32).toString('hex')
    const tokenHash = sha256hex(rawToken)
    const expiresAt = addDays(new Date(), 1) // 24 hours

    await createVerificationToken({ tokenHash, userId: user.id, expiresAt })

    await boss.send('send-verification-email', {
      userId: user.id,
      email: user.email,
      token: rawToken,
    })
  }

  // -------------------------------------------------------------------------
  // verifyEmail
  // -------------------------------------------------------------------------
  async function verifyEmail(token: string): Promise<void> {
    const tokenHash = sha256hex(token)
    const record = await findVerificationToken(tokenHash)

    if (!record) {
      throw new AppError({
        ...ERROR_CODES.INVALID_INPUT,
        message: 'Invalid or expired verification token.',
      })
    }

    if (record.usedAt !== null) {
      throw new AppError({
        ...ERROR_CODES.INVALID_INPUT,
        message: 'This verification token has already been used.',
      })
    }

    if (record.expiresAt < new Date()) {
      throw new AppError({
        ...ERROR_CODES.INVALID_INPUT,
        message: 'This verification token has expired.',
      })
    }

    await markTokenUsed(tokenHash)
    await markEmailVerified(record.userId)
  }

  // -------------------------------------------------------------------------
  // resendVerification
  // -------------------------------------------------------------------------
  async function resendVerification(email: string): Promise<void> {
    const user = await findUserByEmail(email)

    if (!user) {
      throw new AppError({
        ...ERROR_CODES.INVALID_INPUT,
        message: 'No account found with that email address.',
      })
    }

    if (user.emailVerifiedAt !== null) {
      throw new AppError({
        ...ERROR_CODES.INVALID_INPUT,
        message: 'Email already verified.',
      })
    }

    const rawToken = crypto.randomBytes(32).toString('hex')
    const tokenHash = sha256hex(rawToken)
    const expiresAt = addDays(new Date(), 1)

    await createVerificationToken({ tokenHash, userId: user.id, expiresAt })

    await boss.send('send-verification-email', {
      userId: user.id,
      email: user.email,
      token: rawToken,
    })
  }

  // -------------------------------------------------------------------------
  // loginWithEmail
  // -------------------------------------------------------------------------
  async function loginWithEmail(
    input: { email: string; password: string },
    userAgent?: string,
  ): Promise<string> {
    const user = await findUserByEmail(input.email)

    if (!user) {
      throw new AppError(ERROR_CODES.UNAUTHORIZED)
    }

    // Check for active sanction (account block)
    const sanction = await findActiveSanction(user.id)
    if (sanction) {
      throw new AppError({
        ...ERROR_CODES.ACCOUNT_BLOCKED,
        message: `Account blocked: ${sanction.reason}`,
      })
    }

    // Email must be verified before login is permitted
    if (user.emailVerifiedAt === null) {
      throw new AppError(ERROR_CODES.EMAIL_NOT_VERIFIED)
    }

    // Verify password — user must have a password hash (not Google-only account)
    if (!user.passwordHash) {
      throw new AppError(ERROR_CODES.UNAUTHORIZED)
    }

    const passwordValid = await argon2.verify(user.passwordHash, input.password)
    if (!passwordValid) {
      throw new AppError(ERROR_CODES.UNAUTHORIZED)
    }

    // Generate session token
    const rawToken = crypto.randomBytes(32).toString('base64url')
    const sessionId = sha256hex(rawToken)
    const expiresAt = addDays(new Date(), SESSION_TTL_DAYS)

    await createSession({ id: sessionId, userId: user.id, expiresAt, userAgent })

    return rawToken
  }

  // -------------------------------------------------------------------------
  // logout
  // -------------------------------------------------------------------------
  async function logout(sessionId: string): Promise<void> {
    // sessionId here is already the SHA-256 hash (hashed by authenticate middleware
    // before being stored — but actually in routes.ts we hash from the raw cookie)
    await deleteSession(sessionId)
  }

  return { register, verifyEmail, resendVerification, loginWithEmail, logout }
}
