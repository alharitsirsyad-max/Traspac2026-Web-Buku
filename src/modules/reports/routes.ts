/**
 * Reports routes plugin.
 *
 * Registers:
 *  GET  /report-reasons  — public list of reason codes (no auth required)
 *  POST /reports         — submit a report (authenticate + blockedCheck required)
 *
 * Requirements: 15.1–15.7
 */

import type { FastifyInstance } from 'fastify'
import { authenticate } from '../../middleware/authenticate.js'
import { blockedCheck } from '../../middleware/blocked-check.js'
import { getReportReasons, createReport } from './service.js'
import { CreateReportBody } from './schema.js'

export async function reportsRoutes(app: FastifyInstance): Promise<void> {
  // -------------------------------------------------------------------------
  // GET /report-reasons
  // Public endpoint — returns the 8 canonical reason codes.
  // Requirement: 15.7
  // -------------------------------------------------------------------------
  app.get('/report-reasons', {
    handler: async (_request, reply) => {
      const reasons = getReportReasons()
      return reply.status(200).send({ data: reasons })
    },
  })

  // -------------------------------------------------------------------------
  // POST /reports
  // Create a report against a story or message.
  // Requirements: 15.1–15.6
  // -------------------------------------------------------------------------
  app.post('/reports', {
    preHandler: [authenticate, blockedCheck],
    schema: { body: CreateReportBody },
    handler: async (request, reply) => {
      const body = CreateReportBody.parse(request.body)

      const report = await createReport(request.user.id, {
        target_type: body.target_type,
        target_id: body.target_id,
        reasons: body.reasons,
        note: body.note,
      })

      return reply.status(201).send({ data: report })
    },
  })
}
