/**
 * Stories service — business logic for story upload flow and story browsing.
 *
 * Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 6.8, 6.9, 6.10,
 *               7.1, 7.2, 7.3, 7.4, 7.5, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6,
 *               9.1, 9.2
 */

import crypto from 'node:crypto'
import { AppError, ERROR_CODES } from '../../lib/errors.js'
import { generatePublicId } from '../../lib/ids.js'
import { encodeCursor, decodeCursor } from '../../lib/cursor.js'
import {
  getPresignedPutUrl,
  getPresignedGetUrl,
  headObject,
  getObjectRange,
} from '../../lib/r2.js'
import {
  serializeStory,
  type StoryWithAuthor,
  type CallerRole,
} from '../../lib/anon-serializer.js'
import { MAX_PDF_MB, PRESIGNED_GET_TTL_SEC, RATE_LIMIT_UPLOAD_PER_DAY } from '../../config/constants.js'
import {
  countDailyUploads,
  createStory,
  findStoryByPublicId,
  findStoryDetailByPublicId,
  listStories as repoListStories,
  softDeleteStory,
  upsertStoryViewAndIncrementCount,
  type StoryFilters,
  type StoryDetail,
  type StoryWithStats,
  type SelectStory,
  type SelectUser,
} from './repository.js'

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------
const MAX_PDF_BYTES = MAX_PDF_MB * 1024 * 1024

// ---------------------------------------------------------------------------
// Types — Read URL
// ---------------------------------------------------------------------------
export interface ReadUrlResult {
  presigned_url: string
  expires_at: string  // ISO 8601 timestamp
}

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
export interface PresignedUploadResult {
  presigned_url: string
  upload_token: string
  key: string
}

export interface UploadUrlInput {
  content_type: string
  file_size: number
}

export interface ConfirmStoryInput {
  upload_token: string
  title: string
  genres: number[]
  age_rating_id: number
  is_anonymous: boolean
  file_size: number
}

export interface ListStoriesInput {
  cursor?: string
  limit?: number
  genre?: number
  age?: number
  q?: string
  sort?: 'newest' | 'rating'
}

export interface PaginatedStories {
  items: ReturnType<typeof serializeStory>[]
  next_cursor: string | null
}

// ---------------------------------------------------------------------------
// getUploadUrl — Step 1 of the two-step upload flow
// ---------------------------------------------------------------------------
export async function getUploadUrl(
  caller: SelectUser,
  input: UploadUrlInput,
): Promise<PresignedUploadResult> {
  // Reject admins — only regular users may upload stories (req 6.2)
  if (caller.role === 'admin') {
    throw new AppError(ERROR_CODES.FORBIDDEN)
  }

  // Validate content type (req 6.3)
  if (input.content_type !== 'application/pdf') {
    throw new AppError(ERROR_CODES.INVALID_FILE_TYPE)
  }

  // Validate file size (req 6.4)
  if (input.file_size > MAX_PDF_BYTES) {
    throw new AppError({
      ...ERROR_CODES.INVALID_INPUT,
      message: `File size must not exceed ${MAX_PDF_MB} MB.`,
    })
  }

  // Check daily upload rate limit (req 6.5)
  const dailyCount = await countDailyUploads(caller.id)
  if (dailyCount >= RATE_LIMIT_UPLOAD_PER_DAY) {
    throw new AppError(ERROR_CODES.UPLOAD_LIMIT_EXCEEDED)
  }

  // Generate a unique R2 key (req 6.9)
  const uuid = crypto.randomUUID()
  const key = `stories/${uuid}.pdf`

  // Request presigned PUT URL from R2 (valid for 900 seconds / 15 minutes)
  const presigned_url = await getPresignedPutUrl(key, 'application/pdf', 900)

  return {
    presigned_url,
    upload_token: key,
    key,
  }
}

// ---------------------------------------------------------------------------
// confirmUpload — Step 2 of the two-step upload flow
// ---------------------------------------------------------------------------
export async function confirmUpload(
  caller: SelectUser,
  input: ConfirmStoryInput,
): Promise<SelectStory> {
  // Reject admins
  if (caller.role === 'admin') {
    throw new AppError(ERROR_CODES.FORBIDDEN)
  }

  const key = input.upload_token

  // 1. Verify the object exists in R2 (req 6.6)
  const meta = await headObject(key)
  if (!meta) {
    throw new AppError(ERROR_CODES.UPLOAD_TOKEN_INVALID)
  }

  // 2. Verify the file size matches what was declared (req 6.7)
  if (meta.size !== input.file_size) {
    throw new AppError({
      ...ERROR_CODES.INVALID_INPUT,
      message: `Declared file size (${input.file_size}) does not match actual size (${meta.size}).`,
    })
  }

  // 3. Check PDF magic bytes: first 5 bytes must be '%PDF-' (req 6.7)
  const header = await getObjectRange(key, 0, 4)
  const magic = header.toString('ascii')
  if (magic !== '%PDF-') {
    throw new AppError(ERROR_CODES.INVALID_PDF)
  }

  // 4. Create story record in a transaction (req 6.8)
  const publicId = generatePublicId()
  const story = await createStory(
    {
      publicId,
      authorId: caller.id,
      title: input.title,
      isAnonymous: input.is_anonymous,
      ageRatingId: input.age_rating_id,
      pdfKey: key,
      pdfSize: input.file_size,
    },
    input.genres,
  )

  return story
}

// ---------------------------------------------------------------------------
// Helpers — build StoryWithAuthor shape for the anon serializer
// ---------------------------------------------------------------------------
function toStoryWithAuthor(row: StoryWithStats | StoryDetail): StoryWithAuthor {
  const { story, stats, author } = row

  const authorShape = {
    display_name: author.displayName,
    email: author.email,
    avatar_url: author.avatarKey ?? null,
    bio: author.bio,
  }

  const baseStats = {
    view_count: stats.viewCount,
    rating_sum: stats.ratingSum,
    rating_count: stats.ratingCount,
    message_count: stats.messageCount,
    avg_rating:
      stats.ratingCount > 0
        ? stats.ratingSum / stats.ratingCount
        : null,
  }

  if ('storyGenres' in row) {
    // StoryDetail — include genres and age_rating
    return {
      id: story.id,
      public_id: story.publicId,
      title: story.title,
      status: story.status,
      created_at: story.createdAt.toISOString(),
      stats: baseStats,
      genres: row.storyGenres.map((sg) => ({
        id: sg.genre.id,
        name: sg.genre.name,
      })),
      age_rating: {
        id: row.ageRating.id,
        label: row.ageRating.label,
      },
      author_id: story.authorId,
      is_anonymous: story.isAnonymous,
      author: authorShape,
    }
  }

  // StoryWithStats — list item (genres empty, age_rating from JOIN)
  return {
    id: story.id,
    public_id: story.publicId,
    title: story.title,
    status: story.status,
    created_at: story.createdAt.toISOString(),
    stats: baseStats,
    genres: [],
    age_rating: { id: row.ageRating.id, label: row.ageRating.label },
    author_id: story.authorId,
    is_anonymous: story.isAnonymous,
    author: authorShape,
  }
}

// ---------------------------------------------------------------------------
// listStories — req 7.1, 7.4, 7.5
// ---------------------------------------------------------------------------
export async function listStories(
  caller: SelectUser,
  input: ListStoriesInput,
): Promise<PaginatedStories> {
  const callerRole: CallerRole = caller.role === 'admin' ? 'admin' : 'user'

  // Decode cursor if provided
  let decodedCursor: string | undefined
  if (input.cursor) {
    decodedCursor = decodeCursor(input.cursor)
  }

  const filters: StoryFilters = {
    genre: input.genre,
    age: input.age,
    q: input.q,
    sort: input.sort,
    limit: input.limit,
  }

  const limit = Math.min(input.limit ?? 20, 50)

  // Fetch one extra row to determine whether a next page exists
  const rows = await repoListStories({ ...filters, limit: limit + 1 }, decodedCursor)

  const hasMore = rows.length > limit
  const pageRows = hasMore ? rows.slice(0, limit) : rows

  // Build next cursor
  let next_cursor: string | null = null
  if (hasMore && pageRows.length > 0) {
    const last = pageRows[pageRows.length - 1]
    if (last) {
      if (input.sort === 'rating') {
        const avg =
          last.stats.ratingCount > 0
            ? last.stats.ratingSum / last.stats.ratingCount
            : 0
        next_cursor = encodeCursor(`${avg}__${last.story.id}`)
      } else {
        next_cursor = encodeCursor(last.story.createdAt)
      }
    }
  }

  const items = pageRows.map((row) =>
    serializeStory(toStoryWithAuthor(row), callerRole),
  )

  return { items, next_cursor }
}

// ---------------------------------------------------------------------------
// getStoryDetail — req 7.2, 7.3, 7.4
// ---------------------------------------------------------------------------
export async function getStoryDetail(
  caller: SelectUser,
  publicId: string,
): Promise<ReturnType<typeof serializeStory>> {
  const callerRole: CallerRole = caller.role === 'admin' ? 'admin' : 'user'

  const detail = await findStoryDetailByPublicId(publicId)

  if (!detail) {
    throw new AppError(ERROR_CODES.NOT_FOUND)
  }

  // Reject non-active stories (req 7.3)
  if (detail.story.status !== 'active') {
    throw new AppError(ERROR_CODES.NOT_FOUND)
  }

  return serializeStory(toStoryWithAuthor(detail), callerRole)
}

// ---------------------------------------------------------------------------
// getReadUrl — req 8.1, 8.2, 8.3, 8.4, 8.5, 8.6
// ---------------------------------------------------------------------------
/**
 * Returns a presigned GET URL for reading a story's PDF from R2.
 *
 * Flow:
 *  1. Lookup story by publicId — 404 if not found or not active (req 8.6)
 *  2. Upsert story_view row:
 *     - If new view AND caller is not the author → increment view_count (req 8.3, 8.5)
 *     - If repeat view → skip increment (req 8.4)
 *  3. Generate presigned GET URL with TTL = PRESIGNED_GET_TTL_SEC (req 8.1, 8.2)
 *  4. Return presigned_url + expires_at
 */
export async function getReadUrl(
  caller: SelectUser,
  publicId: string,
): Promise<ReadUrlResult> {
  // 1. Lookup story (req 8.6)
  const story = await findStoryByPublicId(publicId)

  if (story?.status !== 'active') {
    throw new AppError(ERROR_CODES.NOT_FOUND)
  }

  // 2. Upsert view and conditionally increment counter atomically (req 8.3, 8.4, 8.5)
  //    Spec §6.5: both operations must be in one transaction
  await upsertStoryViewAndIncrementCount(story.id, caller.id, story.authorId)

  // 3. Generate presigned GET URL (req 8.1, 8.2)
  const presigned_url = await getPresignedGetUrl(story.pdfKey, PRESIGNED_GET_TTL_SEC)

  // Calculate expires_at from now + TTL
  const expires_at = new Date(Date.now() + PRESIGNED_GET_TTL_SEC * 1000).toISOString()

  return { presigned_url, expires_at }
}

// ---------------------------------------------------------------------------
// deleteStory — soft delete (status → 'removed') — req 9.1, 9.2
// ---------------------------------------------------------------------------
/**
 * Soft-deletes a story by setting its status to 'removed'.
 *
 * Only the story's author may delete it. Returns 404 if the story does not
 * exist and 403 FORBIDDEN if the caller is not the author (req 9.2).
 *
 * The story row is NOT removed from the database so it remains visible in
 * the author's dashboard with a 'removed' label (req 9.3).
 */
export async function deleteStory(
  caller: SelectUser,
  publicId: string,
): Promise<void> {
  // Lookup story by public_id
  const story = await findStoryByPublicId(publicId)

  if (!story) {
    throw new AppError(ERROR_CODES.NOT_FOUND)
  }

  // Only the author may delete their own story (req 9.2)
  if (story.authorId !== caller.id) {
    throw new AppError(ERROR_CODES.FORBIDDEN)
  }

  // Soft delete: set status = 'removed' (req 9.1)
  await softDeleteStory(story.id)
}
