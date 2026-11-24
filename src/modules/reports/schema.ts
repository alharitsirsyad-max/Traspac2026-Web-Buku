/**
 * Reports Zod schemas for request validation.
 *
 * Requirements: 15.1, 15.4, 15.7
 */

import { z } from 'zod'

const REPORT_REASON_CODES = [
  'spam',
  'adult_content',
  'hate_speech',
  'violence',
  'harassment',
  'plagiarism',
  'personal_data',
  'other',
] as const

export const CreateReportBody = z.object({
  target_type: z.enum(['story', 'message']),
  target_id: z.string().uuid(),
  reasons: z.array(z.enum(REPORT_REASON_CODES)).min(1),
  note: z.string().optional(),
})

export type CreateReportBody = z.infer<typeof CreateReportBody>
