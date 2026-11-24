/**
 * Stories routes plugin.
 *
 * Registers:
 *  POST   /stories/upload-url       — request presigned PUT URL (step 1)
 *  POST   /stories                  — confirm upload, create story record (step 2)
 *  GET    /stories                  — list active stories with cursor pagination + filters
 *  GET    /stories/:publicId        — get story detail (active only)
 *  GET    /stories/:publicId/read   — get presigned GET URL for reading PDF
 *  DELETE /stories/:id              — soft delete a story (author only)
 *
 * All endpoints require an authenticated session.
 * The /read endpoint additionally requires the user not to be blocked.
 *
 * Requirements: 6.1, 6.2, 7.1, 7.2, 7.5, 8.1, 9.1, 9.2
 */

import type { FastifyInstance } from 'fastify'
import { authenticate } from '../../middleware/authenticate.js'
import { blockedCheck } from '../../middleware/blocked-check.js'
import { getUploadUrl, confirmUpload, listStories, getStoryDetail, getReadUrl, deleteStory } from './service.js'
import { UploadUrlBody, ConfirmStoryBody, ListStoriesQuery } from './schema.js'

export async function storiesRoutes(app: FastifyInstance): Promise<void> {
  // -------------------------------------------------------------------------
  // POST /stories/upload-url
  // Step 1: validate params, enforce rate limit, return presigned PUT URL.
  // -------------------------------------------------------------------------
  app.post('/stories/upload-url', {
    preHandler: [authenticate, blockedCheck],
    schema: { body: UploadUrlBody },
    handler: async (request, reply) => {
      const body = UploadUrlBody.parse(request.body)

      const result = await getUploadUrl(request.user, {
        content_type: body.content_type,
        file_size: body.file_size,
      })

      return reply.status(200).send({ data: result })
    },
  })

  // -------------------------------------------------------------------------
  // POST /stories
  // Step 2: verify upload in R2, validate PDF, create story record.
  // -------------------------------------------------------------------------
  app.post('/stories', {
    preHandler: [authenticate, blockedCheck],
    schema: { body: ConfirmStoryBody },
    handler: async (request, reply) => {
      const body = ConfirmStoryBody.parse(request.body)

      const story = await confirmUpload(request.user, {
        upload_token: body.upload_token,
        title: body.title,
        genres: body.genres,
        age_rating_id: body.age_rating_id,
        is_anonymous: body.is_anonymous,
        file_size: body.file_size,
      })

      return reply.status(201).send({ data: story })
    },
  })

  // -------------------------------------------------------------------------
  // GET /stories
  // List active stories with cursor-based pagination and filters.
  // Requirements: 7.1, 7.5
  // -------------------------------------------------------------------------
  app.get('/stories', {
    preHandler: [authenticate, blockedCheck],
    schema: { querystring: ListStoriesQuery },
    handler: async (request, reply) => {
      const query = ListStoriesQuery.parse(request.query)

      const result = await listStories(request.user, {
        cursor: query.cursor,
        limit: query.limit,
        genre: query.genre,
        age: query.age,
        q: query.q,
        sort: query.sort,
      })

      return reply.status(200).send({ data: result })
    },
  })

  // -------------------------------------------------------------------------
  // GET /stories/:publicId
  // Get detail of a single active story.
  // Requirements: 7.2, 7.3
  // -------------------------------------------------------------------------
  app.get('/stories/:publicId', {
    preHandler: [authenticate, blockedCheck],
    handler: async (request, reply) => {
      const { publicId } = request.params as { publicId: string }

      const story = await getStoryDetail(request.user, publicId)

      return reply.status(200).send({ data: story })
    },
  })

  // -------------------------------------------------------------------------
  // GET /stories/:publicId/read
  // Return a presigned GET URL (TTL 600s) for reading the story's PDF.
  // Requires: authenticated + non-blocked user.
  // View counter logic: first read increments view_count (unless author).
  // Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6
  // -------------------------------------------------------------------------
  app.get('/stories/:publicId/read', {
    preHandler: [authenticate, blockedCheck],
    handler: async (request, reply) => {
      const { publicId } = request.params as { publicId: string }

      const result = await getReadUrl(request.user, publicId)

      return reply.status(200).send({ data: result })
    },
  })

  // -------------------------------------------------------------------------
  // DELETE /stories/:publicId
  // Soft-delete a story: sets status = 'removed'. Author only.
  // Requirements: 9.1, 9.2
  // -------------------------------------------------------------------------
  app.delete('/stories/:publicId', {
    preHandler: [authenticate, blockedCheck],
    handler: async (request, reply) => {
      const { publicId } = request.params as { publicId: string }

      await deleteStory(request.user, publicId)

      return reply.status(204).send()
    },
  })
}
