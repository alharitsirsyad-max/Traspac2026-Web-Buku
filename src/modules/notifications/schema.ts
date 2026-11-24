/**
 * Notifications Zod schemas — request/response validation.
 *
 * Requirements: 19.9–19.12
 */

import { z } from 'zod'

// ---------------------------------------------------------------------------
// NotificationResponse — shape of a notification returned to clients
// ---------------------------------------------------------------------------
export const NotificationResponse = z.object({
  id: z.string().uuid(),
  user_id: z.string().uuid(),
  type: z.string(),
  payload: z.record(z.unknown()),
  read_at: z.string().datetime().nullable(),
  created_at: z.string().datetime(),
})

export type NotificationResponse = z.infer<typeof NotificationResponse>

// ---------------------------------------------------------------------------
// ListNotificationsQuery — query params for GET /notifications
// ---------------------------------------------------------------------------
export const ListNotificationsQuery = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20).optional(),
})

export type ListNotificationsQuery = z.infer<typeof ListNotificationsQuery>

// ---------------------------------------------------------------------------
// MarkReadParams — path params for PATCH /notifications/:id/read
// ---------------------------------------------------------------------------
export const MarkReadParams = z.object({
  id: z.string().uuid(),
})

export type MarkReadParams = z.infer<typeof MarkReadParams>
