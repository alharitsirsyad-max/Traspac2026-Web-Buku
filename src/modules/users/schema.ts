/**
 * Users Zod schemas for request validation.
 *
 * Requirements: 5.1, 21.1
 */

import { z } from 'zod'

// ---------------------------------------------------------------------------
// UpdateProfileBody — PATCH /me/profile
// ---------------------------------------------------------------------------
export const UpdateProfileBody = z.object({
  display_name: z.string().min(2).max(50).optional(),
  bio: z.string().max(500).optional(),
})

export type UpdateProfileBodyType = z.infer<typeof UpdateProfileBody>

// ---------------------------------------------------------------------------
// AvatarUploadUrlBody — POST /me/avatar/upload-url
// ---------------------------------------------------------------------------
export const AvatarUploadUrlBody = z.object({
  content_type: z.string(),
  file_size: z.number(),
})

export type AvatarUploadUrlBodyType = z.infer<typeof AvatarUploadUrlBody>

// ---------------------------------------------------------------------------
// ConfirmAvatarBody — POST /me/avatar
// ---------------------------------------------------------------------------
export const ConfirmAvatarBody = z.object({
  key: z.string(),
})

export type ConfirmAvatarBodyType = z.infer<typeof ConfirmAvatarBody>
