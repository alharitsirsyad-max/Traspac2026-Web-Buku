/**
 * Notifications routes plugin.
 *
 * Registers:
 *  GET   /notifications               — list notifications with cursor pagination
 *  GET   /notifications/unread-count  — get count of unread notifications
 *  PATCH /notifications/:id/read      — mark one notification as read
 *  POST  /notifications/read-all      — mark all notifications as read
 *
 * All endpoints require authentication.
 *
 * Requirements: 19.9, 19.10, 19.11, 19.12
 */

import type { FastifyInstance } from 'fastify'
import { authenticate } from '../../middleware/authenticate.js'
import { blockedCheck } from '../../middleware/blocked-check.js'
import {
  listNotifications,
  getUnreadCount,
  markRead,
  markAllRead,
} from './service.js'
import {
  ListNotificationsQuery,
  MarkReadParams,
} from './schema.js'

export async function notificationsRoutes(app: FastifyInstance): Promise<void> {
  // -------------------------------------------------------------------------
  // GET /notifications
  // List notifications for the authenticated user, cursor-paginated.
  // Requirements: 19.9
  // -------------------------------------------------------------------------
  app.get('/notifications', {
    preHandler: [authenticate, blockedCheck],
    schema: { querystring: ListNotificationsQuery },
    handler: async (request, reply) => {
      const query = ListNotificationsQuery.parse(request.query)

      const result = await listNotifications(
        request.user.id,
        query.cursor,
        query.limit,
      )

      return reply.status(200).send({ data: result })
    },
  })

  // -------------------------------------------------------------------------
  // GET /notifications/unread-count
  // Returns the count of unread notifications.
  // Requirements: 19.10
  // NOTE: This route must be registered BEFORE /notifications/:id/read
  // so Fastify doesn't match "unread-count" as an :id param.
  // -------------------------------------------------------------------------
  app.get('/notifications/unread-count', {
    preHandler: [authenticate, blockedCheck],
    handler: async (request, reply) => {
      const count = await getUnreadCount(request.user.id)

      return reply.status(200).send({ count })
    },
  })

  // -------------------------------------------------------------------------
  // PATCH /notifications/:id/read
  // Mark a single notification as read.
  // Requirements: 19.11
  // -------------------------------------------------------------------------
  app.patch('/notifications/:id/read', {
    preHandler: [authenticate, blockedCheck],
    schema: { params: MarkReadParams },
    handler: async (request, reply) => {
      const { id } = MarkReadParams.parse(request.params)

      await markRead(request.user.id, id)

      return reply.status(200).send({ success: true })
    },
  })

  // -------------------------------------------------------------------------
  // POST /notifications/read-all
  // Mark all notifications as read for the authenticated user.
  // Requirements: 19.12
  // -------------------------------------------------------------------------
  app.post('/notifications/read-all', {
    preHandler: [authenticate, blockedCheck],
    handler: async (request, reply) => {
      await markAllRead(request.user.id)

      return reply.status(200).send({ success: true })
    },
  })
}
