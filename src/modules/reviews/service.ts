/**
 * Reviews service — business logic for reviews and messages.
 *
 * Requirements: 10.1–10.6, 11.1–11.5, 12.1–12.9, 13.1–13.7, 19.1–19.3
 */

import { db } from '../../db/index.js'
import { AppError, ERROR_CODES } from '../../lib/errors.js'
import { decodeCursor } from '../../lib/cursor.js'
import {
  serializeMessage,
  type CallerRole,
  type MessageWithUser as SerializerMessageWithUser,
} from '../../lib/anon-serializer.js'
import { reviews, messages } from '../../db/schema/reviews.js'
import { storyStats } from '../../db/schema/stories.js'
import { eq, sql } from 'drizzle-orm'
import {
  findReviewByUserAndStory,
  getMaxAnonNumber,
  createMessage as repoCreateMessage,
  findMessageById,
  findMessagesByStory,
  findStoryByPublicId,
  type SelectUser,
  type SelectReview,
  type SelectMessage,
  type MessageWithUser,
} from './repository.js'
import { createNotification } from '../notifications/service.js'

// ---------------------------------------------------------------------------
// TODO (Task 26.3 / Task 28.2): When src/modules/reports/service.ts is created,
// its createReport function must call createNotificationsForAllAdmins from
// src/modules/notifications/service.ts after a report is successfully saved.
// See requirements: Req 14.x, 19.4 — report_received notification to all admins.
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface MyIdentityResult {
  has_review: boolean
  is_anonymous: boolean | null
  anon_number: number | null
}

export interface CreateReviewInput {
  rating: 1 | 2 | 3 | 4 | 5
  is_anonymous: boolean
  message?: string
}

export interface CreateMessageInput {
  body: string
  parent_id?: string
}

// ---------------------------------------------------------------------------
// getMyIdentity — req 11.4, 11.5
// ---------------------------------------------------------------------------
export async function getMyIdentity(
  caller: SelectUser,
  publicId: string,
): Promise<MyIdentityResult> {
  const story = await findStoryByPublicId(publicId)
  if (!story) {
    throw new AppError(ERROR_CODES.NOT_FOUND)
  }

  const review = await findReviewByUserAndStory(caller.id, story.id)

  if (!review) {
    return { has_review: false, is_anonymous: null, anon_number: null }
  }

  return {
    has_review: true,
    is_anonymous: review.isAnonymous,
    anon_number: review.anonNumber ?? null,
  }
}

// ---------------------------------------------------------------------------
// createReview — req 10.1–10.6, 11.1
// ---------------------------------------------------------------------------
export async function createReview(
  caller: SelectUser,
  publicId: string,
  input: CreateReviewInput,
): Promise<SelectReview> {
  // 1. Lookup story
  const story = await findStoryByPublicId(publicId)
  if (!story) {
    throw new AppError(ERROR_CODES.NOT_FOUND)
  }

  // 2. Prevent self-review (req 10.2)
  if (story.authorId === caller.id) {
    throw new AppError(ERROR_CODES.SELF_REVIEW)
  }

  // 3. Prevent duplicate review (req 10.3)
  const existing = await findReviewByUserAndStory(caller.id, story.id)
  if (existing) {
    throw new AppError(ERROR_CODES.ALREADY_REVIEWED)
  }

  // 4. Determine anon_number inside a transaction with row-level lock (req 10.4, 10.5)
  const review = await db.transaction(async (tx) => {
    let anonNumber: number | null = null

    if (input.is_anonymous) {
      // Lock the max anon_number for this story to prevent races
      const currentMax = await getMaxAnonNumber(tx, story.id)
      anonNumber = currentMax + 1
    }

    // 5. INSERT review
    const [newReview] = await tx
      .insert(reviews)
      .values({
        storyId: story.id,
        userId: caller.id,
        rating: input.rating,
        isAnonymous: input.is_anonymous,
        anonNumber,
      })
      .returning()

    if (!newReview) {
      throw new Error('Failed to create review')
    }

    // 6. Update story_stats: rating_sum += rating, rating_count += 1 (req 10.1)
    await tx
      .update(storyStats)
      .set({
        ratingSum: sql`${storyStats.ratingSum} + ${input.rating}`,
        ratingCount: sql`${storyStats.ratingCount} + 1`,
      })
      .where(eq(storyStats.storyId, story.id))

    // 7. Optionally insert initial message (req 10.6)
    if (input.message !== undefined && input.message.trim().length > 0) {
      await tx.insert(messages).values({
        storyId: story.id,
        userId: caller.id,
        parentId: null,
        body: input.message,
        isAnonymous: input.is_anonymous,
        status: 'active',
      })

      await tx
        .update(storyStats)
        .set({ messageCount: sql`${storyStats.messageCount} + 1` })
        .where(eq(storyStats.storyId, story.id))
    }

    return newReview
  })

  // 8. Notify story author about new rating (req 10.7, 19.1)
  //    Label respects anonymity — never leaks real identity for anon reviewers (req 13.6)
  //    createNotification self-guard (senderId === userId) handles self-notification (req 19.8)
  const reviewerLabel = input.is_anonymous
    ? `Anonim #${review.anonNumber ?? '?'}`
    : caller.displayName

  await createNotification({
    userId: story.authorId,
    type: 'story_rated',
    payload: {
      story_public_id: story.publicId,
      story_title: story.title,
      rating: input.rating,
      reviewer_label: reviewerLabel,
    },
    senderId: caller.id,
  })

  return review
}

// ---------------------------------------------------------------------------
// createMessage — req 11.2, 11.3, 12.1–12.7, 19.2, 19.3
// ---------------------------------------------------------------------------
export async function createMessage(
  caller: SelectUser,
  publicId: string,
  input: CreateMessageInput,
): Promise<SelectMessage> {
  // 1. Lookup story
  const story = await findStoryByPublicId(publicId)
  if (!story) {
    throw new AppError(ERROR_CODES.NOT_FOUND)
  }

  const isAuthor = story.authorId === caller.id
  let isAnonymous: boolean
  // Captured for notification sender label below
  let reviewForLabel: SelectReview | undefined

  if (isAuthor) {
    // Author can only reply (must supply parent_id) (req 12.3)
    if (!input.parent_id) {
      throw new AppError(ERROR_CODES.FORBIDDEN)
    }

    // Validate parent message (req 12.4, 12.5)
    const parent = await findMessageById(input.parent_id)
    if (parent?.storyId !== story.id) {
      throw new AppError(ERROR_CODES.NOT_FOUND)
    }

    // Author cannot reply to their own messages (req 12.5)
    if (parent.userId === caller.id) {
      throw new AppError(ERROR_CODES.FORBIDDEN)
    }

    // Author's is_anonymous is locked to story.is_anonymous (req 11.3)
    isAnonymous = story.isAnonymous

  } else {
    // Non-author: must have a review first (req 12.1)
    const review = await findReviewByUserAndStory(caller.id, story.id)
    if (!review) {
      throw new AppError(ERROR_CODES.REVIEW_REQUIRED)
    }

    // is_anonymous is locked to the reviewer's choice — input is ignored (req 11.2)
    isAnonymous = review.isAnonymous
    reviewForLabel = review

    // Validate parent if provided
    if (input.parent_id) {
      const parent = await findMessageById(input.parent_id)
      if (parent?.storyId !== story.id) {
        throw new AppError(ERROR_CODES.NOT_FOUND)
      }
    }
  }

  // 2. Create message + increment message_count in transaction (req 12.2)
  const message = await repoCreateMessage({
    storyId: story.id,
    userId: caller.id,
    parentId: input.parent_id ?? null,
    body: input.body,
    isAnonymous,
  })

  // 3. Determine sender label, respecting anonymity (req 13.6, 19.2, 19.3)
  //    Author: label follows story.isAnonymous ("Penulis" if anon, displayName if not)
  //    Non-author: label follows review.isAnonymous ("Anonim #N" if anon, displayName if not)
  const senderLabel = isAuthor
    ? (story.isAnonymous ? 'Penulis' : caller.displayName)
    : (reviewForLabel?.isAnonymous
        ? `Anonim #${reviewForLabel.anonNumber ?? '?'}`
        : caller.displayName)

  // 4. Notify story author about new message (req 12.6, 19.2)
  //    createNotification self-guard prevents self-notification when author sends to self (req 19.8)
  await createNotification({
    userId: story.authorId,
    type: 'message_received',
    payload: {
      story_public_id: story.publicId,
      story_title: story.title,
      message_id: message.id,
      sender_label: senderLabel,
    },
    senderId: caller.id,
  })

  // 5. If this is a reply, notify the parent message owner (req 12.7, 19.3)
  //    createNotification self-guard handles the case where parent owner == sender (req 19.8)
  if (input.parent_id) {
    const parent = await findMessageById(input.parent_id)
    if (parent && parent.userId !== caller.id) {
      await createNotification({
        userId: parent.userId,
        type: 'message_reply',
        payload: {
          story_public_id: story.publicId,
          message_id: message.id,
          sender_label: senderLabel,
        },
        senderId: caller.id,
      })
    }
  }

  return message
}

// ---------------------------------------------------------------------------
// listMessages — req 12.9, 13.3
// Returns cursor-paginated root messages with one level of replies,
// each serialised through the anon serializer.
// ---------------------------------------------------------------------------
export interface PaginatedMessages {
  items: ReturnType<typeof serializeMessage>[]
  next_cursor: string | null
}

export async function listMessages(
  caller: SelectUser,
  publicId: string,
  cursor?: string,
  limit?: number,
): Promise<PaginatedMessages> {
  const story = await findStoryByPublicId(publicId)
  if (!story) {
    throw new AppError(ERROR_CODES.NOT_FOUND)
  }

  const callerRole: CallerRole = caller.role === 'admin' ? 'admin' : 'user'

  // Decode cursor before passing to repository (cursor is base64url-encoded)
  const decodedCursor = cursor ? decodeCursor(cursor) : undefined

  const { items, next_cursor } = await findMessagesByStory({
    storyId: story.id,
    cursor: decodedCursor,
    limit,
  })

  const serialized = items.map((item) => {
    const msgShape = toSerializerMessageShape(item)
    const serializedParent = serializeMessage(msgShape, story.authorId, callerRole)

    const serializedReplies = (item.replies ?? []).map((reply) => {
      const replyShape = toSerializerMessageShape(reply)
      return serializeMessage(replyShape, story.authorId, callerRole)
    })

    return { ...serializedParent, replies: serializedReplies }
  })

  return { items: serialized, next_cursor }
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function toSerializerMessageShape(item: MessageWithUser): SerializerMessageWithUser {
  return {
    ...item.message,
    user_id: item.message.userId,
    is_anonymous: item.message.isAnonymous,
    anon_number: undefined,
    user: {
      display_name: item.user.displayName,
      email: item.user.email,
      avatar_url: item.user.avatarKey ?? null,
      bio: item.user.bio,
    },
  }
}
