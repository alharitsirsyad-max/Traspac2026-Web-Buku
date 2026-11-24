/**
 * Reviews repository — Drizzle queries for reviews and messages.
 *
 * Requirements: 10.1, 10.4, 11.2, 12.2
 */

import { and, desc, eq, isNull, sql } from 'drizzle-orm'
import { db } from '../../db/index.js'
import { reviews, messages } from '../../db/schema/reviews.js'
import { stories, storyStats } from '../../db/schema/stories.js'
import { users } from '../../db/schema/users.js'
import { encodeCursor } from '../../lib/cursor.js'

// ---------------------------------------------------------------------------
// Inferred types
// ---------------------------------------------------------------------------
export type SelectReview = typeof reviews.$inferSelect
export type SelectMessage = typeof messages.$inferSelect
export type SelectUser = typeof users.$inferSelect

export interface ReviewWithUser {
  review: SelectReview
  user: SelectUser
}

export interface MessageWithUser {
  message: SelectMessage
  user: SelectUser
  replies?: MessageWithUser[]
}

export interface CreateReviewInput {
  storyId: string
  userId: string
  rating: number
  isAnonymous: boolean
  anonNumber: number | null
}

export interface CreateMessageInput {
  storyId: string
  userId: string
  parentId: string | null
  body: string
  isAnonymous: boolean
}

// ---------------------------------------------------------------------------
// findReviewByUserAndStory
// ---------------------------------------------------------------------------
export async function findReviewByUserAndStory(
  userId: string,
  storyId: string,
): Promise<SelectReview | undefined> {
  return db.query.reviews.findFirst({
    where: and(eq(reviews.userId, userId), eq(reviews.storyId, storyId)),
  })
}

// ---------------------------------------------------------------------------
// findReviewByUserAndStoryForAnon — alias for anonymous locking checks
// ---------------------------------------------------------------------------
export async function findReviewByUserAndStoryForAnon(
  userId: string,
  storyId: string,
): Promise<SelectReview | undefined> {
  return findReviewByUserAndStory(userId, storyId)
}

// ---------------------------------------------------------------------------
// getMaxAnonNumber — SELECT MAX(anon_number) FOR UPDATE (serialises concurrent reviews)
// Must be called inside a transaction.
// ---------------------------------------------------------------------------
export async function getMaxAnonNumber(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  storyId: string,
): Promise<number> {
  const result = await tx
    .select({ max: sql<number | null>`MAX(${reviews.anonNumber})` })
    .from(reviews)
    .where(eq(reviews.storyId, storyId))
    .for('update')

  return result[0]?.max ?? 0
}

// ---------------------------------------------------------------------------
// createReview — INSERT into reviews and update story_stats in one transaction
// Also optionally inserts an initial message.
// ---------------------------------------------------------------------------
export async function createReview(
  input: CreateReviewInput,
  initialMessage?: string,
): Promise<SelectReview> {
  return db.transaction(async (tx) => {
    // 1. Insert review
    const [review] = await tx
      .insert(reviews)
      .values({
        storyId: input.storyId,
        userId: input.userId,
        rating: input.rating,
        isAnonymous: input.isAnonymous,
        anonNumber: input.anonNumber,
      })
      .returning()

    if (!review) {
      throw new Error('Failed to create review')
    }

    // 2. Update story_stats: rating_sum += rating, rating_count += 1
    await tx
      .update(storyStats)
      .set({
        ratingSum: sql`${storyStats.ratingSum} + ${input.rating}`,
        ratingCount: sql`${storyStats.ratingCount} + 1`,
      })
      .where(eq(storyStats.storyId, input.storyId))

    // 3. Optionally insert initial message (sent alongside review)
    if (initialMessage !== undefined && initialMessage.trim().length > 0) {
      await tx.insert(messages).values({
        storyId: input.storyId,
        userId: input.userId,
        parentId: null,
        body: initialMessage,
        isAnonymous: input.isAnonymous,
      })

      await tx
        .update(storyStats)
        .set({ messageCount: sql`${storyStats.messageCount} + 1` })
        .where(eq(storyStats.storyId, input.storyId))
    }

    return review
  })
}

// ---------------------------------------------------------------------------
// findMessageById
// ---------------------------------------------------------------------------
export async function findMessageById(
  id: string,
): Promise<SelectMessage | undefined> {
  return db.query.messages.findFirst({
    where: eq(messages.id, id),
  })
}

// ---------------------------------------------------------------------------
// createMessage — INSERT message + update story_stats.message_count
// ---------------------------------------------------------------------------
export async function createMessage(
  input: CreateMessageInput,
): Promise<SelectMessage> {
  return db.transaction(async (tx) => {
    const [message] = await tx
      .insert(messages)
      .values({
        storyId: input.storyId,
        userId: input.userId,
        parentId: input.parentId,
        body: input.body,
        isAnonymous: input.isAnonymous,
        status: 'active',
      })
      .returning()

    if (!message) {
      throw new Error('Failed to create message')
    }

    await tx
      .update(storyStats)
      .set({ messageCount: sql`${storyStats.messageCount} + 1` })
      .where(eq(storyStats.storyId, input.storyId))

    return message
  })
}

// ---------------------------------------------------------------------------
// findMessagesByStory — cursor-based, parent messages + one level of replies
// Returns only root messages (parentId IS NULL) with their direct replies.
// ---------------------------------------------------------------------------
export interface FindMessagesOptions {
  storyId: string
  cursor?: string
  limit?: number
}

export interface PagedMessages {
  items: MessageWithUser[]
  next_cursor: string | null
}

export async function findMessagesByStory(
  opts: FindMessagesOptions,
): Promise<PagedMessages> {
  const limit = Math.min(opts.limit ?? 20, 50)

  // Build conditions for root messages
  const conditions = [
    eq(messages.storyId, opts.storyId),
    eq(messages.status, 'active'),
    isNull(messages.parentId),
  ]

  if (opts.cursor) {
    conditions.push(sql`${messages.createdAt} < ${opts.cursor}::timestamptz`)
  }

  // Fetch root messages + their authors
  const rootRows = await db
    .select({ message: messages, user: users })
    .from(messages)
    .innerJoin(users, eq(messages.userId, users.id))
    .where(and(...conditions))
    .orderBy(desc(messages.createdAt))
    .limit(limit + 1)

  const hasMore = rootRows.length > limit
  const pageRows = hasMore ? rootRows.slice(0, limit) : rootRows

  // Build next_cursor from the last root message's createdAt
  let next_cursor: string | null = null
  if (hasMore && pageRows.length > 0) {
    const last = pageRows[pageRows.length - 1]
    if (last) next_cursor = encodeCursor(last.message.createdAt)
  }

  // Fetch replies for all root messages in a single query
  const rootIds = pageRows.map((r) => r.message.id)
  let replyMap = new Map<string, MessageWithUser[]>()

  if (rootIds.length > 0) {
    const replyRows = await db
      .select({ message: messages, user: users })
      .from(messages)
      .innerJoin(users, eq(messages.userId, users.id))
      .where(
        and(
          eq(messages.storyId, opts.storyId),
          eq(messages.status, 'active'),
          sql`${messages.parentId} = ANY(ARRAY[${sql.join(
            rootIds.map((id) => sql`${id}::uuid`),
            sql`, `,
          )}])`,
        ),
      )
      .orderBy(desc(messages.createdAt))

    replyMap = replyRows.reduce((acc, row) => {
      const parentId = row.message.parentId
      if (!parentId) return acc
      const existing = acc.get(parentId) ?? []
      acc.set(parentId, [...existing, { message: row.message, user: row.user }])
      return acc
    }, new Map<string, MessageWithUser[]>())
  }

  const items: MessageWithUser[] = pageRows.map((row) => ({
    message: row.message,
    user: row.user,
    replies: replyMap.get(row.message.id) ?? [],
  }))

  return { items, next_cursor }
}

// ---------------------------------------------------------------------------
// findStoryForReview — lookup story by publicId (used by reviews service)
// ---------------------------------------------------------------------------
export async function findStoryByPublicId(
  publicId: string,
) {
  return db.query.stories.findFirst({
    where: eq(stories.publicId, publicId),
  })
}
