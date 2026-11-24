/**
 * Users service — business logic for profile management, avatar upload,
 * and author dashboard.
 *
 * Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 14.1, 14.2, 14.3, 14.4, 14.5, 18.7
 */

import crypto from 'node:crypto'
import { AppError, ERROR_CODES } from '../../lib/errors.js'
import { getPresignedPutUrl, headObject } from '../../lib/r2.js'
import { MAX_AVATAR_MB, PRESIGNED_PUT_TTL_SEC } from '../../config/constants.js'
import { isNull, or, gt, and, eq } from 'drizzle-orm'
import { db } from '../../db/index.js'
import { userSanctions } from '../../db/schema/sanctions.js'
import {
  findUserById,
  updateUserProfile,
  updateAvatarKey,
  getDashboardData,
  type SelectUser,
  type SelectUserSanction,
  type DashboardStoryRow,
} from './repository.js'
import { markMessagesRead as repoMarkMessagesRead, findStoryByPublicId } from '../stories/repository.js'

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------
const MAX_AVATAR_BYTES = MAX_AVATAR_MB * 1024 * 1024

const ALLOWED_AVATAR_TYPES: Record<string, string> = {
  'image/jpeg': 'jpeg',
  'image/png': 'png',
  'image/webp': 'webp',
}

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
export interface MeResult {
  user: SelectUser
  pending_sanction: SelectUserSanction | null
}

export interface UpdateProfileInput {
  display_name?: string
  bio?: string
}

export interface AvatarUploadUrlInput {
  content_type: string
  file_size: number
}

export interface AvatarUploadUrlResult {
  presigned_url: string
  key: string
}

export interface DashboardResult {
  stories: DashboardStoryRow[]
}

// ---------------------------------------------------------------------------
// getPendingSanction — next pending sanction (effective in the future, not revoked)
// ---------------------------------------------------------------------------
async function getPendingSanction(
  userId: string,
): Promise<SelectUserSanction | null> {
  const now = new Date()
  const result = await db.query.userSanctions.findFirst({
    where: and(
      eq(userSanctions.userId, userId),
      isNull(userSanctions.revokedAt),
      gt(userSanctions.effectiveAt, now),
      or(
        isNull(userSanctions.expiresAt),
        gt(userSanctions.expiresAt, now),
      ),
    ),
    orderBy: (t, { asc }) => [asc(t.effectiveAt)],
  })

  return result ?? null
}

// ---------------------------------------------------------------------------
// Task 21.2 — getMe
// Requirements: 5.6, 18.7
// ---------------------------------------------------------------------------
export async function getMe(caller: SelectUser): Promise<MeResult> {
  const user = await findUserById(caller.id)

  if (!user) {
    throw new AppError(ERROR_CODES.NOT_FOUND)
  }

  const pendingSanction = await getPendingSanction(caller.id)

  return {
    user,
    pending_sanction: pendingSanction,
  }
}

// ---------------------------------------------------------------------------
// Task 21.3 — updateProfile
// Requirements: 5.1, 5.2
// ---------------------------------------------------------------------------
export async function updateProfile(
  caller: SelectUser,
  input: UpdateProfileInput,
): Promise<SelectUser> {
  // Validate display_name length (2–50 chars) — requirement 5.1
  if (input.display_name !== undefined) {
    if (input.display_name.length < 2 || input.display_name.length > 50) {
      throw new AppError({
        ...ERROR_CODES.INVALID_INPUT,
        message: 'display_name must be between 2 and 50 characters.',
      })
    }
  }

  // Validate bio max 500 chars — requirement 5.2
  if (input.bio !== undefined && input.bio.length > 500) {
    throw new AppError({
      ...ERROR_CODES.INVALID_INPUT,
      message: 'bio must not exceed 500 characters.',
    })
  }

  return updateUserProfile(caller.id, {
    displayName: input.display_name,
    bio: input.bio,
  })
}

// ---------------------------------------------------------------------------
// Task 22.1 — getAvatarUploadUrl
// Requirements: 5.3, 5.4
// ---------------------------------------------------------------------------
export async function getAvatarUploadUrl(
  caller: SelectUser,
  input: AvatarUploadUrlInput,
): Promise<AvatarUploadUrlResult> {
  // Validate content type — requirement 5.3
  const ext = ALLOWED_AVATAR_TYPES[input.content_type]
  if (!ext) {
    throw new AppError(ERROR_CODES.INVALID_FILE_TYPE)
  }

  // Validate file size ≤ MAX_AVATAR_MB — requirement 5.4
  if (input.file_size > MAX_AVATAR_BYTES) {
    throw new AppError(ERROR_CODES.INVALID_FILE_TYPE)
  }

  // Generate unique R2 key
  const uuid = crypto.randomUUID()
  const key = `avatars/${caller.id}/${uuid}.${ext}`

  // Request presigned PUT URL
  const presigned_url = await getPresignedPutUrl(key, input.content_type, PRESIGNED_PUT_TTL_SEC)

  return { presigned_url, key }
}

// ---------------------------------------------------------------------------
// Task 22.2 — confirmAvatar
// Requirements: 5.5
// ---------------------------------------------------------------------------
export async function confirmAvatar(
  caller: SelectUser,
  key: string,
): Promise<SelectUser> {
  // Verify the object exists in R2 — requirement 5.5
  const meta = await headObject(key)
  if (!meta) {
    throw new AppError(ERROR_CODES.UPLOAD_TOKEN_INVALID)
  }

  // Update avatar key in DB
  await updateAvatarKey(caller.id, key)

  const user = await findUserById(caller.id)
  if (!user) {
    throw new AppError(ERROR_CODES.NOT_FOUND)
  }

  return user
}

// ---------------------------------------------------------------------------
// Task 23.1 — getDashboard
// Requirements: 14.1, 14.2, 14.3, 14.5
// ---------------------------------------------------------------------------
export async function getDashboard(
  caller: SelectUser,
): Promise<DashboardResult> {
  // Admins may not use the author dashboard — requirement 14.5
  if (caller.role === 'admin') {
    throw new AppError(ERROR_CODES.FORBIDDEN)
  }

  const storyRows = await getDashboardData(caller.id)

  return { stories: storyRows }
}

// ---------------------------------------------------------------------------
// Task 23.2 — markMessagesRead
// Requirements: 14.4
// ---------------------------------------------------------------------------
export async function markMessagesRead(
  caller: SelectUser,
  publicId: string,
): Promise<void> {
  // Lookup story by publicId
  const story = await findStoryByPublicId(publicId)

  if (!story) {
    throw new AppError(ERROR_CODES.NOT_FOUND)
  }

  // Reuse the existing repository function from stories module
  await repoMarkMessagesRead(story.id, caller.id)
}
