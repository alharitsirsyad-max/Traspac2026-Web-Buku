/**
 * Stories Zod schemas for request validation.
 *
 * Requirements: 6.1, 7.1, 21.1
 */

import { z } from 'zod'

// ---------------------------------------------------------------------------
// UploadUrlBody — step 1: request a presigned PUT URL
// ---------------------------------------------------------------------------
export const UploadUrlBody = z.object({
  title: z.string().min(3).max(150),
  genres: z.array(z.number().int()).min(1).max(5),
  age_rating_id: z.number().int(),
  content_type: z.literal('application/pdf'),
  file_size: z.number().positive(),
})

export type UploadUrlBodyType = z.infer<typeof UploadUrlBody>

// ---------------------------------------------------------------------------
// ConfirmStoryBody — step 2: confirm upload and create story record
// ---------------------------------------------------------------------------
export const ConfirmStoryBody = z.object({
  upload_token: z.string().min(1),
  title: z.string().min(3).max(150),
  genres: z.array(z.number().int()).min(1).max(5),
  age_rating_id: z.number().int(),
  is_anonymous: z.boolean(),
  file_size: z.number().positive(),
})

export type ConfirmStoryBodyType = z.infer<typeof ConfirmStoryBody>

// ---------------------------------------------------------------------------
// ListStoriesQuery — GET /stories query parameters
// ---------------------------------------------------------------------------
export const ListStoriesQuery = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(50).optional(),
  genre: z.coerce.number().int().positive().optional(),
  age: z.coerce.number().int().positive().optional(),
  q: z.string().max(150).optional(),
  sort: z.enum(['newest', 'rating']).optional(),
})

export type ListStoriesQueryType = z.infer<typeof ListStoriesQuery>
