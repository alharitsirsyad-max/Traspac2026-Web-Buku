/**
 * Reviews & Messages Zod schemas for request validation.
 *
 * Requirements: 10.1, 12.2, 21.1
 */

import { z } from 'zod'

// ---------------------------------------------------------------------------
// CreateReviewBody — POST /stories/:publicId/reviews
// ---------------------------------------------------------------------------
export const CreateReviewBody = z.object({
  /** Star rating 1–5 */
  rating: z.number().int().min(1).max(5),
  /** Whether the reviewer wishes to remain anonymous in this box */
  is_anonymous: z.boolean(),
  /** Optional message sent together with the review */
  message: z.string().min(1).max(2000).optional(),
})

export type CreateReviewBodyType = z.infer<typeof CreateReviewBody>

// ---------------------------------------------------------------------------
// CreateMessageBody — POST /stories/:publicId/messages
// ---------------------------------------------------------------------------
export const CreateMessageBody = z.object({
  /** Message body, 1–2000 characters */
  body: z.string().min(1).max(2000),
  /** Optional parent message UUID for replies */
  parent_id: z.string().uuid().optional(),
})

export type CreateMessageBodyType = z.infer<typeof CreateMessageBody>

// ---------------------------------------------------------------------------
// ListMessagesQuery — GET /stories/:publicId/messages
// ---------------------------------------------------------------------------
export const ListMessagesQuery = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(50).optional(),
})

export type ListMessagesQueryType = z.infer<typeof ListMessagesQuery>
