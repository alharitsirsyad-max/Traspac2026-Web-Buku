/**
 * blockedCheck — preHandler hook
 *
 * Checks whether the authenticated user has an active sanction (timestamp-based,
 * no cron required). A sanction is "active" when:
 *
 *   revoked_at IS NULL
 *   AND effective_at <= now()
 *   AND (expires_at IS NULL OR expires_at > now())
 *
 * If blocked:
 *   1. Delete ALL sessions for the user (req 18.8)
 *   2. Throw AppError(ACCOUNT_BLOCKED) with reason + expires_at in the message
 *
 * Exempt routes (do NOT add blockedCheck there):
 *   POST /auth/logout — req 4.3
 *   GET  /health
 *   GET  /auth/google, GET /auth/google/callback — no user yet in OAuth flow
 *   GET  /report-reasons — public, no auth
 *
 * Requirements: 18.8, 18.9, 18.10
 */

import type { FastifyRequest, FastifyReply } from 'fastify'
import { and, eq, gt, isNull, lte, or } from 'drizzle-orm'
import { db } from '../db/index.js'
import { userSanctions } from '../db/schema/sanctions.js'
import { sessions } from '../db/schema/users.js'
import { AppError, ERROR_CODES } from '../lib/errors.js'

export async function blockedCheck(
  request: FastifyRequest,
  _reply: FastifyReply,
): Promise<void> {
  const userId = request.user?.id
  // authenticate runs before this; if no user, authenticate already threw.
  if (!userId) return

  const now = new Date()

  // Query for the first active sanction matching the block condition.
  const activeSanction = await db.query.userSanctions.findFirst({
    where: and(
      eq(userSanctions.userId, userId),
      isNull(userSanctions.revokedAt),        // req 18.10: revoked → not blocked
      lte(userSanctions.effectiveAt, now),     // req 18.8:  effective_at <= now
      or(
        isNull(userSanctions.expiresAt),       // permanent sanction
        gt(userSanctions.expiresAt, now),      // req 18.9: not yet expired
      ),
    ),
  })

  if (!activeSanction) return

  // Req 18.8: delete all sessions for this user on block.
  await db.delete(sessions).where(eq(sessions.userId, userId))

  // Build a descriptive message that includes reason and expiry for the client.
  const expiryInfo = activeSanction.expiresAt
    ? ` Expires at: ${activeSanction.expiresAt.toISOString()}.`
    : ' This is a permanent block.'

  throw new AppError({
    ...ERROR_CODES.ACCOUNT_BLOCKED,
    message: `${ERROR_CODES.ACCOUNT_BLOCKED.message} Reason: ${activeSanction.reason}.${expiryInfo}`,
  })
}
