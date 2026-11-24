/**
 * Reviews routes plugin.
 *
 * Registers:
 *  POST  /stories/:publicId/reviews      — create review (+ optional message)
 *  GET   /stories/:publicId/my-identity  — get caller's anon status for a box
 *  POST  /stories/:publicId/messages     — send a message (rate limited)
 *  GET   /stories/:publicId/messages     — list messages with cursor pagination
 *
 * All endpoints require authentication + blocked check.
 *
 * Requirements: 10.1, 11.4, 12.2, 12.8, 12.9
 */

import type { FastifyInstance } from 'fastify'
import { authenticate } from '../../middleware/authenticate.js'
import { blockedCheck } from '../../middleware/blocked-check.js'
import {
  createReview,
  getMyIdentity,
  createMessage,
  listMessages,
} from './service.js'
import {
  CreateReviewBody,
  CreateMessageBody,
  ListMessagesQuery,
} from './schema.js'

export async function reviewsRoutes(app: FastifyInstance): Promise<void> {
  // -------------------------------------------------------------------------
  // POST /stories/:publicId/reviews
  // Create a star review (1–5) for a story. One review per user per story.
  // Requirements: 10.1–10.6, 11.1
  // -------------------------------------------------------------------------
  app.post('/stories/:publicId/reviews', {
    preHandler: [authenticate, blockedCheck],
    schema: { body: CreateReviewBody },
    handler: async (request, reply) => {
      const { publicId } = request.params as { publicId: string }
      const body = CreateReviewBody.parse(request.body)

      const review = await createReview(request.user, publicId, {
        rating: body.rating as 1 | 2 | 3 | 4 | 5,
        is_anonymous: body.is_anonymous,
        message: body.message,
      })

      return reply.status(201).send({ data: review })
    },
  })

  // -------------------------------------------------------------------------
  // GET /stories/:publicId/my-identity
  // Returns the caller's lock status for a story box.
  // Requirements: 11.4, 11.5
  // -------------------------------------------------------------------------
  app.get('/stories/:publicId/my-identity', {
    preHandler: [authenticate, blockedCheck],
    handler: async (request, reply) => {
      const { publicId } = request.params as { publicId: string }

      const identity = await getMyIdentity(request.user, publicId)

      return reply.status(200).send({ data: identity })
    },
  })

  // -------------------------------------------------------------------------
  // POST /stories/:publicId/messages
  // Send a message or reply. Rate limited to 10/min/user.
  // Requirements: 12.1–12.8
  // -------------------------------------------------------------------------
  app.post('/stories/:publicId/messages', {
    preHandler: [authenticate, blockedCheck],
    schema: { body: CreateMessageBody },
    config: {
      rateLimit: {
        max: 10,
        timeWindow: '1 minute',
        keyGenerator: (req) =>
          `msg_${(req as { user?: { id?: string } }).user?.id ?? req.ip}`,
      },
    },
    handler: async (request, reply) => {
      const { publicId } = request.params as { publicId: string }
      const body = CreateMessageBody.parse(request.body)

      const message = await createMessage(request.user, publicId, {
        body: body.body,
        parent_id: body.parent_id,
      })

      return reply.status(201).send({ data: message })
    },
  })

  // -------------------------------------------------------------------------
  // GET /stories/:publicId/messages
  // List active messages with cursor-based pagination + one level of replies.
  // Requirements: 12.9
  // -------------------------------------------------------------------------
  app.get('/stories/:publicId/messages', {
    preHandler: [authenticate, blockedCheck],
    schema: { querystring: ListMessagesQuery },
    handler: async (request, reply) => {
      const { publicId } = request.params as { publicId: string }
      const query = ListMessagesQuery.parse(request.query)

      const result = await listMessages(
        request.user,
        publicId,
        query.cursor,
        query.limit,
      )

      return reply.status(200).send({ data: result })
    },
  })
}
