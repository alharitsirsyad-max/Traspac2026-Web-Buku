/**
 * Admin Zod schemas for request validation.
 *
 * Requirements: 29.4
 */

import { z } from 'zod'

// ---------------------------------------------------------------------------
// Query schemas
// ---------------------------------------------------------------------------

export const ListUsersQuery = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20).optional(),
  search: z.string().optional(),
})

export const ListReportsQuery = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20).optional(),
  status: z.enum(['waiting', 'processing', 'done']).optional(),
  target_type: z.enum(['story', 'message']).optional(),
})

// ---------------------------------------------------------------------------
// Body schemas
// ---------------------------------------------------------------------------

export const UpdateReportStatusBody = z.object({
  to: z.enum(['processing', 'done']),
})

// ---------------------------------------------------------------------------
// Params schemas
// ---------------------------------------------------------------------------

export const AdminParams = z.object({
  id: z.string().uuid(),
})

// ---------------------------------------------------------------------------
// Content moderation schemas (task 30.2) — req 17.1, 17.2
// ---------------------------------------------------------------------------

export const UpdateStoryStatusBody = z.object({
  status: z.enum(['active', 'hidden', 'removed']),
})

export const UpdateMessageStatusBody = z.object({
  status: z.enum(['active', 'removed']),
})

// ---------------------------------------------------------------------------
// Sanction schemas (task 33.4) — req 18.1–18.6
// ---------------------------------------------------------------------------

export const CreateSanctionBody = z.object({
  type: z.enum(['temporary', 'permanent']),
  duration_hours: z.number().int().min(1).max(8760).optional(),
  reason: z.string().min(5).max(1000),
  grace_minutes: z.union([z.literal(30), z.literal(60)]),
})
