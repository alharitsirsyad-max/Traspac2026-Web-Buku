/**
 * Notifications service — business logic for creating and managing notifications.
 *
 * Requirements: 19.1–19.12
 */

import { AppError, ERROR_CODES } from '../../lib/errors.js'
import {
  createNotification as repoCreateNotification,
  createManyNotifications,
  listNotifications as repoListNotifications,
  getUnreadCount as repoGetUnreadCount,
  markOneRead,
  markAllRead as repoMarkAllRead,
  findAdminUserIds,
  findNotificationById,
  type SelectNotification,
  type PaginatedNotifications,
} from './repository.js'

// Re-export type for consumers
export type { PaginatedNotifications, SelectNotification }

// ---------------------------------------------------------------------------
// createNotification — Req 19.8: skip self-notifications
// ---------------------------------------------------------------------------
export async function createNotification(input: {
  userId: string
  type: string
  payload: Record<string, unknown>
  senderId?: string
}): Promise<void> {
  // CRITICAL: never create a self-notification (req 19.8)
  if (input.senderId !== undefined && input.senderId === input.userId) {
    return
  }

  await repoCreateNotification({
    userId: input.userId,
    type: input.type,
    payload: input.payload,
  })
}

// ---------------------------------------------------------------------------
// createNotificationsForAllAdmins — notify all admins, filtering out senderId
// ---------------------------------------------------------------------------
export async function createNotificationsForAllAdmins(input: {
  type: string
  payload: Record<string, unknown>
  senderId?: string
}): Promise<void> {
  const adminIds = await findAdminUserIds()

  const targets = input.senderId
    ? adminIds.filter((id) => id !== input.senderId)
    : adminIds

  if (targets.length === 0) return

  await createManyNotifications(
    targets.map((userId) => ({
      userId,
      type: input.type,
      payload: input.payload,
    })),
  )
}

// ---------------------------------------------------------------------------
// listNotifications — cursor-based paginated list for a user (req 19.9)
// ---------------------------------------------------------------------------
export async function listNotifications(
  userId: string,
  cursor?: string,
  limit?: number,
): Promise<PaginatedNotifications> {
  return repoListNotifications(userId, cursor, limit)
}

// ---------------------------------------------------------------------------
// getUnreadCount — count unread notifications (req 19.10)
// ---------------------------------------------------------------------------
export async function getUnreadCount(userId: string): Promise<number> {
  return repoGetUnreadCount(userId)
}

// ---------------------------------------------------------------------------
// markRead — mark a single notification as read (req 19.11)
// Throws NOT_FOUND if notification doesn't exist or belongs to a different user.
// ---------------------------------------------------------------------------
export async function markRead(
  userId: string,
  notificationId: string,
): Promise<void> {
  const notification = await findNotificationById(notificationId)

  if (notification?.userId !== userId) {
    throw new AppError(ERROR_CODES.NOT_FOUND)
  }

  await markOneRead(userId, notificationId)
}

// ---------------------------------------------------------------------------
// markAllRead — mark all notifications as read for a user (req 19.12)
// ---------------------------------------------------------------------------
export async function markAllRead(userId: string): Promise<void> {
  await repoMarkAllRead(userId)
}
