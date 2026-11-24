/**
 * authenticate — preHandler hook
 *
 * 1. Read session cookie (name from config.SESSION_COOKIE_NAME)
 * 2. SHA-256 hex hash the raw token
 * 3. Query sessions WHERE id = hash AND expires_at > now()
 * 4. Load the associated user
 * 5. Set request.user
 * 6. Slide the session TTL (update expires_at = now() + SESSION_TTL_DAYS)
 *
 * Throws AppError(UNAUTHORIZED) / AppError(SESSION_EXPIRED) on failure.
 *
 * Requirements: 2.1, 2.2, 2.4, 2.5, 2.7
 */

import crypto from 'node:crypto'
import { FastifyRequest, FastifyReply } from 'fastify'
import { eq, and, gt } from 'drizzle-orm'
import { db } from '../db/index.js'
import { sessions, users } from '../db/schema/users.js'
import { config } from '../config/env.js'
import { SESSION_TTL_DAYS } from '../config/constants.js'
import { AppError, ERROR_CODES } from '../lib/errors.js'

// ---------------------------------------------------------------------------
// Type augmentation — adds `request.user` to all Fastify requests
// ---------------------------------------------------------------------------
export type SelectUser = typeof users.$inferSelect

declare module 'fastify' {
  interface FastifyRequest {
    user: SelectUser
  }
}

// ---------------------------------------------------------------------------
// Helper: compute new expiry (now + SESSION_TTL_DAYS)
// ---------------------------------------------------------------------------
function newExpiry(): Date {
  const expiry = new Date()
  expiry.setDate(expiry.getDate() + SESSION_TTL_DAYS)
  return expiry
}

// ---------------------------------------------------------------------------
// authenticate preHandler hook
// ---------------------------------------------------------------------------
export async function authenticate(
  request: FastifyRequest,
  _reply: FastifyReply,
): Promise<void> {
  // 1. Read the session cookie
  const rawToken: string | undefined = request.cookies[config.SESSION_COOKIE_NAME]

  if (!rawToken) {
    throw new AppError(ERROR_CODES.UNAUTHORIZED)
  }

  // 2. SHA-256 hex hash of the raw token
  const hash = crypto.createHash('sha256').update(rawToken).digest('hex')

  // 3. Query session: id = hash AND expires_at > now()
  const now = new Date()

  const session = await db.query.sessions.findFirst({
    where: and(eq(sessions.id, hash), gt(sessions.expiresAt, now)),
    with: { user: true },
  })

  if (!session) {
    // Could be not found OR already expired — treat both the same way for
    // security (don't reveal which). Use SESSION_EXPIRED for better UX.
    throw new AppError(ERROR_CODES.SESSION_EXPIRED)
  }

  // 4. Set request.user
  request.user = session.user

  // 5. Sliding TTL: extend the session on every authenticated request
  const updatedExpiry = newExpiry()
  await db
    .update(sessions)
    .set({ expiresAt: updatedExpiry })
    .where(eq(sessions.id, hash))
}
