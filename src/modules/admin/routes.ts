/**
 * Admin routes plugin.
 *
 * Registers:
 *  GET   /admin/summary                   — counts: pending/processing reports + blocked users
 *  GET   /admin/users                     — list users (cursor-paginated + search)
 *  GET   /admin/users/:id                 — get user detail (sanctions, story/report counts)
 *  GET   /admin/reports                   — list reports (cursor-paginated + filters)
 *  GET   /admin/reports/:id               — get report detail (reporter + history)
 *  PATCH /admin/reports/:id/status        — update report status
 *  PATCH /admin/stories/:id/status        — update story status (req 17.1)
 *  PATCH /admin/messages/:id/status       — update message status (req 17.2)
 *  GET   /admin/stories/:id               — get story with real identity (req 17.5)
 *  POST  /admin/users/:id/sanctions       — create sanction (req 18.1–18.6)
 *  DELETE /admin/sanctions/:id            — revoke sanction (req 18.10–18.11)
 *
 * All endpoints require authentication + admin role.
 *
 * Requirements: 29.5, 17.1, 17.2, 17.5, 18.1–18.11
 */

import type { FastifyInstance } from 'fastify'
import { authenticate } from '../../middleware/authenticate.js'
import { requireRole } from '../../middleware/require-role.js'
import {
  listUsers,
  getUserDetail,
  listReports,
  getReportDetail,
  updateReportStatus,
  updateStoryStatus,
  updateMessageStatus,
  getStoryWithIdentity,
  createSanction,
  revokeSanction,
  getSummary,
} from './service.js'
import {
  ListUsersQuery,
  ListReportsQuery,
  UpdateReportStatusBody,
  UpdateStoryStatusBody,
  UpdateMessageStatusBody,
  CreateSanctionBody,
  AdminParams,
} from './schema.js'

export async function adminRoutes(app: FastifyInstance): Promise<void> {
  const adminGuard = [authenticate, requireRole('admin')]

  // -------------------------------------------------------------------------
  // GET /admin/summary
  // Returns counts: pending reports, processing reports, blocked users.
  // Requirements: 16.2
  // -------------------------------------------------------------------------
  app.get('/admin/summary', {
    preHandler: adminGuard,
    handler: async (_request, reply) => {
      const summary = await getSummary()
      return reply.status(200).send({ data: summary })
    },
  })

  // -------------------------------------------------------------------------
  // GET /admin/users
  // List all users with optional search, cursor-paginated.
  // Requirements: 29.2
  // -------------------------------------------------------------------------
  app.get('/admin/users', {
    preHandler: adminGuard,
    schema: { querystring: ListUsersQuery },
    handler: async (request, reply) => {
      const query = ListUsersQuery.parse(request.query)

      const result = await listUsers({
        cursor: query.cursor,
        limit: query.limit,
        search: query.search,
      })

      return reply.status(200).send({ data: result })
    },
  })

  // -------------------------------------------------------------------------
  // GET /admin/users/:id
  // Get user detail including sanctions, story count, and report count.
  // Requirements: 29.2
  // -------------------------------------------------------------------------
  app.get('/admin/users/:id', {
    preHandler: adminGuard,
    schema: { params: AdminParams },
    handler: async (request, reply) => {
      const { id } = AdminParams.parse(request.params)

      const result = await getUserDetail(request.user.id, id)

      return reply.status(200).send({ data: result })
    },
  })

  // -------------------------------------------------------------------------
  // GET /admin/reports
  // List reports with optional status/targetType filter, cursor-paginated.
  // Requirements: 29.2
  // -------------------------------------------------------------------------
  app.get('/admin/reports', {
    preHandler: adminGuard,
    schema: { querystring: ListReportsQuery },
    handler: async (request, reply) => {
      const query = ListReportsQuery.parse(request.query)

      const result = await listReports({
        cursor: query.cursor,
        limit: query.limit,
        status: query.status,
        targetType: query.target_type,
      })

      return reply.status(200).send({ data: result })
    },
  })

  // -------------------------------------------------------------------------
  // GET /admin/reports/:id
  // Get report detail with reporter info and status history.
  // Requirements: 29.2
  // -------------------------------------------------------------------------
  app.get('/admin/reports/:id', {
    preHandler: adminGuard,
    schema: { params: AdminParams },
    handler: async (request, reply) => {
      const { id } = AdminParams.parse(request.params)

      const result = await getReportDetail(id)

      return reply.status(200).send({ data: result })
    },
  })

  // -------------------------------------------------------------------------
  // PATCH /admin/reports/:id/status
  // Update report status with transition validation.
  // Requirements: 29.3
  // -------------------------------------------------------------------------
  app.patch('/admin/reports/:id/status', {
    preHandler: adminGuard,
    schema: { params: AdminParams, body: UpdateReportStatusBody },
    handler: async (request, reply) => {
      const { id } = AdminParams.parse(request.params)
      const body = UpdateReportStatusBody.parse(request.body)

      await updateReportStatus(request.user.id, id, body.to)

      return reply.status(200).send({ success: true })
    },
  })

  // -------------------------------------------------------------------------
  // PATCH /admin/stories/:id/status
  // Update story status (active | hidden | removed).
  // Requirements: 17.1
  // -------------------------------------------------------------------------
  app.patch('/admin/stories/:id/status', {
    preHandler: adminGuard,
    schema: { params: AdminParams, body: UpdateStoryStatusBody },
    handler: async (request, reply) => {
      const { id } = AdminParams.parse(request.params)
      const body = UpdateStoryStatusBody.parse(request.body)

      await updateStoryStatus(request.user.id, id, body.status)

      return reply.status(200).send({ success: true })
    },
  })

  // -------------------------------------------------------------------------
  // PATCH /admin/messages/:id/status
  // Update message status (active | removed).
  // Requirements: 17.2
  // -------------------------------------------------------------------------
  app.patch('/admin/messages/:id/status', {
    preHandler: adminGuard,
    schema: { params: AdminParams, body: UpdateMessageStatusBody },
    handler: async (request, reply) => {
      const { id } = AdminParams.parse(request.params)
      const body = UpdateMessageStatusBody.parse(request.body)

      await updateMessageStatus(request.user.id, id, body.status)

      return reply.status(200).send({ success: true })
    },
  })

  // -------------------------------------------------------------------------
  // GET /admin/stories/:id
  // Get story with real author identity (no anonymizer) for admin review.
  // Requirements: 17.5
  // -------------------------------------------------------------------------
  app.get('/admin/stories/:id', {
    preHandler: adminGuard,
    schema: { params: AdminParams },
    handler: async (request, reply) => {
      const { id } = AdminParams.parse(request.params)

      const result = await getStoryWithIdentity(id)

      return reply.status(200).send({ data: result })
    },
  })

  // -------------------------------------------------------------------------
  // POST /admin/users/:id/sanctions
  // Create a sanction against a user.
  // Requirements: 18.1–18.6
  // -------------------------------------------------------------------------
  app.post('/admin/users/:id/sanctions', {
    preHandler: adminGuard,
    schema: { params: AdminParams, body: CreateSanctionBody },
    handler: async (request, reply) => {
      const { id } = AdminParams.parse(request.params)
      const body = CreateSanctionBody.parse(request.body)

      const sanction = await createSanction(request.user.id, id, body)

      return reply.status(201).send({ data: sanction })
    },
  })

  // -------------------------------------------------------------------------
  // DELETE /admin/sanctions/:id
  // Revoke an existing sanction.
  // Requirements: 18.10–18.11
  // -------------------------------------------------------------------------
  app.delete('/admin/sanctions/:id', {
    preHandler: adminGuard,
    schema: { params: AdminParams },
    handler: async (request, reply) => {
      const { id } = AdminParams.parse(request.params)

      await revokeSanction(request.user.id, id)

      return reply.status(200).send({ success: true })
    },
  })
}
