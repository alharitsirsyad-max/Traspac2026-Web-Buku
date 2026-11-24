/**
 * Master data routes plugin.
 *
 * Registers:
 *  GET /genres
 *  GET /age-ratings
 *
 * Both endpoints require an authenticated session.
 * Queries Drizzle directly — no service layer needed for simple lookups.
 *
 * Requirements: 24.1, 24.2
 */

import type { FastifyInstance } from 'fastify'
import { asc } from 'drizzle-orm'
import { db } from '../../db/index.js'
import { genres, ageRatings } from '../../db/schema/master.js'
import { authenticate } from '../../middleware/authenticate.js'

export async function masterRoutes(app: FastifyInstance): Promise<void> {
  // -------------------------------------------------------------------------
  // GET /genres
  // Returns all genres ordered by id ascending (req 24.1)
  // -------------------------------------------------------------------------
  app.get('/genres', {
    preHandler: authenticate,
    handler: async (_request, reply) => {
      const rows = await db.select().from(genres).orderBy(asc(genres.id))
      return reply.status(200).send({ data: rows })
    },
  })

  // -------------------------------------------------------------------------
  // GET /age-ratings
  // Returns all age ratings ordered by sort_order ascending (req 24.2)
  // -------------------------------------------------------------------------
  app.get('/age-ratings', {
    preHandler: authenticate,
    handler: async (_request, reply) => {
      const rows = await db
        .select()
        .from(ageRatings)
        .orderBy(asc(ageRatings.sortOrder))
      return reply.status(200).send({ data: rows })
    },
  })
}
