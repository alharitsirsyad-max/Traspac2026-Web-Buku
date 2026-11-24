/**
 * Sanctions repository — Drizzle queries for user sanctions.
 *
 * Requirements: 18.1–18.11
 */

import { and, eq, gt, isNull, or } from 'drizzle-orm'
import { db } from '../../db/index.js'
import { userSanctions } from '../../db/schema/sanctions.js'

// Re-export inferred type for consumers
export type SelectSanction = typeof userSanctions.$inferSelect

// ---------------------------------------------------------------------------
// createSanction
// - effective_at = now() + graceMins minutes
// - expires_at   = effective_at + durationHours hours (temporary only)
// - notified_at  = now()
// ---------------------------------------------------------------------------
export async function createSanction(input: {
  userId: string
  adminId: string
  type: 'temporary' | 'permanent'
  reason: string
  graceMins: number
  durationHours?: number
}): Promise<SelectSanction> {
  const now = new Date()

  const effectiveAt = new Date(now.getTime() + input.graceMins * 60 * 1000)

  const expiresAt =
    input.type === 'temporary' && input.durationHours !== undefined
      ? new Date(effectiveAt.getTime() + input.durationHours * 60 * 60 * 1000)
      : null

  const result = await db
    .insert(userSanctions)
    .values({
      userId: input.userId,
      adminId: input.adminId,
      type: input.type,
      reason: input.reason,
      notifiedAt: now,
      effectiveAt,
      expiresAt,
    })
    .returning()

  const sanction = result[0]
  if (!sanction) {
    throw new Error('Failed to create sanction — no row returned')
  }
  return sanction
}

// ---------------------------------------------------------------------------
// findActiveSanctionByUser — returns the active/pending sanction if one exists.
// Condition: revoked_at IS NULL AND (expires_at IS NULL OR expires_at > now())
// ---------------------------------------------------------------------------
export async function findActiveSanctionByUser(
  userId: string,
): Promise<SelectSanction | undefined> {
  const now = new Date()

  return db.query.userSanctions.findFirst({
    where: and(
      eq(userSanctions.userId, userId),
      isNull(userSanctions.revokedAt),
      or(isNull(userSanctions.expiresAt), gt(userSanctions.expiresAt, now)),
    ),
  })
}

// ---------------------------------------------------------------------------
// revokeSanction — set revoked_at = now()
// ---------------------------------------------------------------------------
export async function revokeSanction(sanctionId: string): Promise<void> {
  await db
    .update(userSanctions)
    .set({ revokedAt: new Date() })
    .where(eq(userSanctions.id, sanctionId))
}

// ---------------------------------------------------------------------------
// findSanctionById
// ---------------------------------------------------------------------------
export async function findSanctionById(
  id: string,
): Promise<SelectSanction | undefined> {
  return db.query.userSanctions.findFirst({
    where: eq(userSanctions.id, id),
  })
}
