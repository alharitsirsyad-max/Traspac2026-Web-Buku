/**
 * Users routes plugin.
 *
 * Registers:
 *  GET    /me                            — get current user profile + pending sanction
 *  PATCH  /me/profile                    — update display_name and/or bio
 *  POST   /me/avatar/upload-url          — request presigned PUT URL for avatar
 *  POST   /me/avatar                     — confirm avatar upload
 *  GET    /me/dashboard                  — get author dashboard (stories + stats)
 *  POST   /stories/:publicId/messages/read — mark all messages in a story as read
 *
 * Requirements: 5.1, 5.3, 5.5, 5.6, 14.1, 14.4
 */

import type { FastifyInstance } from 'fastify'
import { authenticate } from '../../middleware/authenticate.js'
import { blockedCheck } from '../../middleware/blocked-check.js'
import {
  getMe,
  updateProfile,
  getAvatarUploadUrl,
  confirmAvatar,
  getDashboard,
  markMessagesRead,
} from './service.js'
import { UpdateProfileBody, AvatarUploadUrlBody, ConfirmAvatarBody } from './schema.js'

export async function usersRoutes(app: FastifyInstance): Promise<void> {
  // -------------------------------------------------------------------------
  // GET /me
  // Returns the current user's profile and any pending sanction.
  // Requirements: 5.6, 18.7
  // -------------------------------------------------------------------------
  app.get('/me', {
    preHandler: [authenticate, blockedCheck],
    handler: async (request, reply) => {
      const result = await getMe(request.user)
      return reply.status(200).send({ data: result })
    },
  })

  // -------------------------------------------------------------------------
  // PATCH /me/profile
  // Update display_name and/or bio.
  // Requirements: 5.1, 5.2
  // -------------------------------------------------------------------------
  app.patch('/me/profile', {
    preHandler: [authenticate, blockedCheck],
    schema: { body: UpdateProfileBody },
    handler: async (request, reply) => {
      const body = UpdateProfileBody.parse(request.body)

      const user = await updateProfile(request.user, {
        display_name: body.display_name,
        bio: body.bio,
      })

      return reply.status(200).send({ data: user })
    },
  })

  // -------------------------------------------------------------------------
  // POST /me/avatar/upload-url
  // Step 1: validate params, return presigned PUT URL for avatar upload.
  // Requirements: 5.3, 5.4
  // -------------------------------------------------------------------------
  app.post('/me/avatar/upload-url', {
    preHandler: [authenticate, blockedCheck],
    schema: { body: AvatarUploadUrlBody },
    handler: async (request, reply) => {
      const body = AvatarUploadUrlBody.parse(request.body)

      const result = await getAvatarUploadUrl(request.user, {
        content_type: body.content_type,
        file_size: body.file_size,
      })

      return reply.status(200).send({ data: result })
    },
  })

  // -------------------------------------------------------------------------
  // POST /me/avatar
  // Step 2: confirm avatar upload by verifying the object exists in R2.
  // Requirements: 5.5
  // -------------------------------------------------------------------------
  app.post('/me/avatar', {
    preHandler: [authenticate, blockedCheck],
    schema: { body: ConfirmAvatarBody },
    handler: async (request, reply) => {
      const body = ConfirmAvatarBody.parse(request.body)

      const user = await confirmAvatar(request.user, body.key)

      return reply.status(200).send({ data: user })
    },
  })

  // -------------------------------------------------------------------------
  // GET /me/dashboard
  // Returns the author's stories with stats and unread message counts.
  // Requirements: 14.1, 14.2, 14.3, 14.5
  // -------------------------------------------------------------------------
  app.get('/me/dashboard', {
    preHandler: [authenticate, blockedCheck],
    handler: async (request, reply) => {
      const result = await getDashboard(request.user)
      return reply.status(200).send({ data: result })
    },
  })

  // -------------------------------------------------------------------------
  // POST /stories/:publicId/messages/read
  // Mark all unread messages for a story as read by the author.
  // Requirements: 14.4
  // -------------------------------------------------------------------------
  app.post('/stories/:publicId/messages/read', {
    preHandler: [authenticate, blockedCheck],
    handler: async (request, reply) => {
      const { publicId } = request.params as { publicId: string }

      await markMessagesRead(request.user, publicId)

      return reply.status(204).send()
    },
  })
}
