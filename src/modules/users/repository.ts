/**
 * Users repository — all Drizzle queries for user profile and dashboard.
 *
 * Requirements: 14.1, 14.3
 */

import { eq, ne, and, isNull, sql } from 'drizzle-orm'
import { db } from '../../db/index.js'
import { users } from '../../db/schema/users.js'
import { stories, storyStats } from '../../db/schema/stories.js'
import { messages } from '../../db/schema/reviews.js'
import { userSanctions } from '../../db/schema/sanctions.js'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
export type SelectUser = typeof users.$inferSelect
export type SelectUserSanction = typeof userSanctions.$inferSelect

export interface UpdateProfileInput {
  displayName?: string
  bio?: string
}

export interface DashboardStoryRow {
  id: string
  publicId: string
  title: string
  isAnonymous: boolean
  status: 'active' | 'hidden' | 'removed'
  createdAt: Date
  viewCount: number
  ratingSum: number
  ratingCount: number
  messageCount: number
  avgRating: number | null
  unreadMessageCount: number
}

// ---------------------------------------------------------------------------
// findUserById
// ---------------------------------------------------------------------------
export async function findUserById(
  id: string,
): Promise<SelectUser | undefined> {
  return db.query.users.findFirst({
    where: eq(users.id, id),
  })
}

// ---------------------------------------------------------------------------
// updateUserProfile — UPDATE users SET display_name, bio
// ---------------------------------------------------------------------------
export async function updateUserProfile(
  userId: string,
  input: UpdateProfileInput,
): Promise<SelectUser> {
  const updates: Partial<typeof users.$inferInsert> = {
    updatedAt: new Date(),
  }

  if (input.displayName !== undefined) {
    updates.displayName = input.displayName
  }
  if (input.bio !== undefined) {
    updates.bio = input.bio
  }

  const [updated] = await db
    .update(users)
    .set(updates)
    .where(eq(users.id, userId))
    .returning()

  if (!updated) {
    throw new Error('Failed to update user profile — no row returned')
  }

  return updated
}

// ---------------------------------------------------------------------------
// updateAvatarKey — UPDATE users SET avatar_key
// ---------------------------------------------------------------------------
export async function updateAvatarKey(
  userId: string,
  avatarKey: string,
): Promise<void> {
  await db
    .update(users)
    .set({ avatarKey, updatedAt: new Date() })
    .where(eq(users.id, userId))
}

// ---------------------------------------------------------------------------
// getUnreadMessageCountPerStory
// ---------------------------------------------------------------------------
export async function getUnreadMessageCountPerStory(
  storyId: string,
  authorId: string,
): Promise<number> {
  const result = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(messages)
    .where(
      and(
        eq(messages.storyId, storyId),
        ne(messages.userId, authorId),
        isNull(messages.readByAuthorAt),
        eq(messages.status, 'active'),
      ),
    )

  return result[0]?.count ?? 0
}

// ---------------------------------------------------------------------------
// getDashboardData — stories WHERE author_id = userId AND status != 'removed',
// JOIN story_stats, plus unread_message_count per story
// ---------------------------------------------------------------------------
export async function getDashboardData(
  userId: string,
): Promise<DashboardStoryRow[]> {
  const rows = await db
    .select({
      id: stories.id,
      publicId: stories.publicId,
      title: stories.title,
      isAnonymous: stories.isAnonymous,
      status: stories.status,
      createdAt: stories.createdAt,
      viewCount: storyStats.viewCount,
      ratingSum: storyStats.ratingSum,
      ratingCount: storyStats.ratingCount,
      messageCount: storyStats.messageCount,
      unreadMessageCount: sql<number>`
        (
          SELECT count(*)::int
          FROM messages m
          WHERE m.story_id = ${stories.id}
            AND m.user_id != ${userId}
            AND m.read_by_author_at IS NULL
            AND m.status = 'active'
        )
      `,
    })
    .from(stories)
    .innerJoin(storyStats, eq(stories.id, storyStats.storyId))
    .where(
      and(
        eq(stories.authorId, userId),
        ne(stories.status, 'removed'),
      ),
    )
    .orderBy(stories.createdAt)

  return rows.map((r) => ({
    ...r,
    avgRating: r.ratingCount > 0 ? r.ratingSum / r.ratingCount : null,
  }))
}
