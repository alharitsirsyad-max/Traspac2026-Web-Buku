/**
 * pg-boss job handler for 'cleanup-expired'.
 *
 * Deletes expired sessions and expired unused email verification tokens.
 * Scheduled daily at 2am UTC via pg-boss.
 */

import { and, lt, isNull } from 'drizzle-orm'
import { db } from '../db/index.js'
import { sessions, emailVerificationTokens } from '../db/schema/users.js'

export async function cleanupExpiredHandler(): Promise<void> {
  const now = new Date()

  // Delete expired sessions
  await db.delete(sessions).where(lt(sessions.expiresAt, now))

  // Delete expired unused verification tokens
  await db
    .delete(emailVerificationTokens)
    .where(
      and(
        lt(emailVerificationTokens.expiresAt, now),
        isNull(emailVerificationTokens.usedAt),
      ),
    )
}
