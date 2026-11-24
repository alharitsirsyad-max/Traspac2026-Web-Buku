/**
 * Notifications repository — Drizzle queries for notifications.
 *
 * Requirements: 19.1–19.12
 */

import { and, count, desc, eq, isNull, lt } from 'drizzle-orm'
import { db } from '../../db/index.js'
import { notifications } from '../../db/schema/notifications.js'
import { users } from '../../db/schema/users.js'
import { decodeCursor, encodeCursor } from '../../lib/cursor.js'

// ---------------------------------------------------------------------------
// Inferred types
// ---------------------------------------------------------------------------
export type SelectNotification = typeof notifications.$inferSelect

export interface PaginatedNotifications {
  notifications: SelectNotification[]
  nextCursor: string | null
}

// ---------------------------------------------------------------------------
// createNotification — INSERT a single notification
// ---------------------------------------------------------------------------
export async function createNotification(input: {
  userId: string
  type: string
  payload: Record<string, unknown>
}): Promise<void> {
  await db.insert(notifications).values({
    userId: input.userId,
    type: input.type,
    payload: input.payload,
  })
}

// ---------------------------------------------------------------------------
// createManyNotifications — batch INSERT multiple notifications
// ---------------------------------------------------------------------------
export async function createManyNotifications(
  inputs: Array<{ userId: string; type: string; payload: Record<string, unknown> }>,
): Promise<void> {
  if (inputs.length === 0) return

  await db.insert(notifications).values(
    inputs.map((input) => ({
      userId: input.userId,
      type: input.type,
      payload: input.payload,
    })),
  )
}

// ---------------------------------------------------------------------------
// listNotifications — cursor-based pagination ordered by created_at DESC
// ---------------------------------------------------------------------------
export async function listNotifications(
  userId: string,
  cursor?: string,
  limit = 20,
): Promise<PaginatedNotifications> {
  const pageSize = Math.min(limit, 50)

  const conditions = [eq(notifications.userId, userId)]

  if (cursor) {
    const decoded = decodeCursor(cursor)
    conditions.push(lt(notifications.createdAt, new Date(decoded)))
  }

  const rows = await db
    .select()
    .from(notifications)
    .where(and(...conditions))
    .orderBy(desc(notifications.createdAt))
    .limit(pageSize + 1)

  const hasMore = rows.length > pageSize
  const pageRows = hasMore ? rows.slice(0, pageSize) : rows

  let nextCursor: string | null = null
  if (hasMore && pageRows.length > 0) {
    const last = pageRows[pageRows.length - 1]
    if (last) nextCursor = encodeCursor(last.createdAt)
  }

  return { notifications: pageRows, nextCursor }
}

// ---------------------------------------------------------------------------
// getUnreadCount — COUNT WHERE read_at IS NULL
// ---------------------------------------------------------------------------
export async function getUnreadCount(userId: string): Promise<number> {
  const result = await db
    .select({ count: count() })
    .from(notifications)
    .where(and(eq(notifications.userId, userId), isNull(notifications.readAt)))

  return result[0]?.count ?? 0
}

// ---------------------------------------------------------------------------
// markOneRead — UPDATE read_at = now() WHERE id = notificationId AND user_id = userId
// ---------------------------------------------------------------------------
export async function markOneRead(
  userId: string,
  notificationId: string,
): Promise<void> {
  await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(
      and(
        eq(notifications.id, notificationId),
        eq(notifications.userId, userId),
      ),
    )
}

// ---------------------------------------------------------------------------
// markAllRead — UPDATE read_at = now() WHERE user_id = userId AND read_at IS NULL
// ---------------------------------------------------------------------------
export async function markAllRead(userId: string): Promise<void> {
  await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(
      and(eq(notifications.userId, userId), isNull(notifications.readAt)),
    )
}

// ---------------------------------------------------------------------------
// findAdminUserIds — SELECT id FROM users WHERE role = 'admin'
// ---------------------------------------------------------------------------
export async function findAdminUserIds(): Promise<string[]> {
  const rows = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.role, 'admin'))

  return rows.map((r) => r.id)
}

// ---------------------------------------------------------------------------
// findNotificationById — lookup a single notification (used by service for NOT_FOUND check)
// ---------------------------------------------------------------------------
export async function findNotificationById(
  id: string,
): Promise<SelectNotification | undefined> {
  return db.query.notifications.findFirst({
    where: eq(notifications.id, id),
  })
}
