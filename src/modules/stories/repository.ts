/**
 * Stories repository — all Drizzle queries for stories-related tables.
 *
 * Requirements: 6.8, 7.1, 7.2, 8.3, 8.5, 9.1
 */

import { eq, and, desc, ilike, sql, gt, SQL } from 'drizzle-orm'
import { db } from '../../db/index.js'
import {
  stories,
  storyStats,
  storyGenres,
  storyViews,
} from '../../db/schema/stories.js'
import { genres, ageRatings } from '../../db/schema/master.js'
import { messages } from '../../db/schema/reviews.js'
import { users } from '../../db/schema/users.js'

// ---------------------------------------------------------------------------
// Types inferred from schema
// ---------------------------------------------------------------------------
export type SelectStory = typeof stories.$inferSelect
export type SelectStoryStats = typeof storyStats.$inferSelect
export type SelectUser = typeof users.$inferSelect
export type SelectGenre = typeof genres.$inferSelect
export type SelectAgeRating = typeof ageRatings.$inferSelect

/** Full story row joined with stats and author (for list endpoint). */
export interface StoryWithStats {
  story: SelectStory
  stats: SelectStoryStats
  author: SelectUser
  ageRating: SelectAgeRating
}

/** Full story row joined with stats, author, genres, and age rating (for detail endpoint). */
export interface StoryDetail {
  story: SelectStory
  stats: SelectStoryStats
  author: SelectUser
  storyGenres: Array<{ genre: SelectGenre }>
  ageRating: SelectAgeRating
}

export interface CreateStoryInput {
  publicId: string
  authorId: string
  title: string
  isAnonymous: boolean
  ageRatingId: number
  pdfKey: string
  pdfSize: number
}

export interface StoryFilters {
  genre?: number
  age?: number
  q?: string
  sort?: 'newest' | 'rating'
  limit?: number
}

// ---------------------------------------------------------------------------
// createStory — INSERT stories + story_genres + story_stats in a transaction
// ---------------------------------------------------------------------------
export async function createStory(
  input: CreateStoryInput,
  genreIds: number[],
): Promise<SelectStory> {
  return db.transaction(async (tx) => {
    // 1. Insert story
    const [story] = await tx
      .insert(stories)
      .values({
        publicId: input.publicId,
        authorId: input.authorId,
        title: input.title,
        isAnonymous: input.isAnonymous,
        ageRatingId: input.ageRatingId,
        pdfKey: input.pdfKey,
        pdfSize: input.pdfSize,
        status: 'active',
      })
      .returning()

    if (!story) {
      throw new Error('Failed to create story — no row returned')
    }

    // 2. Insert story_genres
    if (genreIds.length > 0) {
      await tx.insert(storyGenres).values(
        genreIds.map((genreId) => ({
          storyId: story.id,
          genreId,
        })),
      )
    }

    // 3. Insert story_stats initialized to 0
    await tx.insert(storyStats).values({
      storyId: story.id,
      viewCount: 0,
      ratingSum: 0,
      ratingCount: 0,
      messageCount: 0,
    })

    return story
  })
}

// ---------------------------------------------------------------------------
// findStoryByPublicId
// ---------------------------------------------------------------------------
export async function findStoryByPublicId(
  publicId: string,
): Promise<SelectStory | undefined> {
  return db.query.stories.findFirst({
    where: eq(stories.publicId, publicId),
  })
}

// ---------------------------------------------------------------------------
// findStoryById
// ---------------------------------------------------------------------------
export async function findStoryById(
  id: string,
): Promise<SelectStory | undefined> {
  return db.query.stories.findFirst({
    where: eq(stories.id, id),
  })
}

// ---------------------------------------------------------------------------
// findStoriesByAuthor
// ---------------------------------------------------------------------------
export async function findStoriesByAuthor(
  authorId: string,
): Promise<SelectStory[]> {
  return db.query.stories.findMany({
    where: eq(stories.authorId, authorId),
    orderBy: desc(stories.createdAt),
  })
}

// ---------------------------------------------------------------------------
// countDailyUploads — count today's uploads for rate limiting
// ---------------------------------------------------------------------------
export async function countDailyUploads(userId: string): Promise<number> {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const result = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(stories)
    .where(and(eq(stories.authorId, userId), gt(stories.createdAt, today)))

  return result[0]?.count ?? 0
}

// ---------------------------------------------------------------------------
// softDeleteStory — set status = 'removed'
// ---------------------------------------------------------------------------
export async function softDeleteStory(storyId: string): Promise<void> {
  await db
    .update(stories)
    .set({ status: 'removed' })
    .where(eq(stories.id, storyId))
}

// ---------------------------------------------------------------------------
// listStories — cursor-based pagination with filters (genre, age, q, sort)
// Returns StoryWithStats[] including author for serialisation.
// ---------------------------------------------------------------------------
export async function listStories(
  filters: StoryFilters,
  cursor?: string,
): Promise<StoryWithStats[]> {
  const limit = Math.min(filters.limit ?? 20, 50)
  const conditions: SQL[] = [eq(stories.status, 'active')]

  // Filter by age rating
  if (filters.age !== undefined) {
    conditions.push(eq(stories.ageRatingId, filters.age))
  }

  // Filter by title search (ILIKE)
  if (filters.q !== undefined && filters.q.length > 0) {
    conditions.push(ilike(stories.title, `%${filters.q}%`))
  }

  // Cursor-based pagination
  // For newest sort: cursor encodes ISO timestamp (created_at)
  // For rating sort: cursor encodes a composite "<avg_rating_float>__<id>"
  if (cursor !== undefined && cursor.length > 0) {
    if (filters.sort === 'rating') {
      // cursor = "<avg>__<uuid>" — fetch rows with lower avg, or same avg but lower id
      const [avgStr, id] = cursor.split('__')
      const avg = parseFloat(avgStr ?? '0')
      conditions.push(
        sql`(CASE WHEN ${storyStats.ratingCount} = 0 THEN 0 ELSE ${storyStats.ratingSum}::float / ${storyStats.ratingCount} END) < ${avg}
            OR (
              (CASE WHEN ${storyStats.ratingCount} = 0 THEN 0 ELSE ${storyStats.ratingSum}::float / ${storyStats.ratingCount} END) = ${avg}
              AND ${stories.id} < ${id}
            )`,
      )
    } else {
      // newest: cursor is ISO timestamp
      conditions.push(sql`${stories.createdAt} < ${cursor}::timestamptz`)
    }
  }

  // Base query — include author and age_rating JOINs
  let query = db
    .selectDistinct({ story: stories, stats: storyStats, author: users, ageRating: ageRatings })
    .from(stories)
    .innerJoin(storyStats, eq(stories.id, storyStats.storyId))
    .innerJoin(users, eq(stories.authorId, users.id))
    .innerJoin(ageRatings, eq(stories.ageRatingId, ageRatings.id))
    .where(and(...conditions))
    .limit(limit)
    .$dynamic()

  // Filter by genre (requires JOIN with story_genres)
  if (filters.genre !== undefined) {
    query = query.innerJoin(
      storyGenres,
      and(
        eq(storyGenres.storyId, stories.id),
        eq(storyGenres.genreId, filters.genre),
      ),
    )
  }

  // Sort order
  if (filters.sort === 'rating') {
    query = query.orderBy(
      desc(
        sql`CASE WHEN ${storyStats.ratingCount} = 0 THEN 0 ELSE ${storyStats.ratingSum}::float / ${storyStats.ratingCount} END`,
      ),
      desc(stories.id),
    )
  } else {
    // Default: newest
    query = query.orderBy(desc(stories.createdAt))
  }

  const results = await query

  return results.map((r) => ({
    story: r.story,
    stats: r.stats,
    author: r.author,
    ageRating: r.ageRating,
  }))
}

// ---------------------------------------------------------------------------
// findStoryDetailByPublicId — full JOIN for detail endpoint
// Returns null if not found.
// ---------------------------------------------------------------------------
export async function findStoryDetailByPublicId(
  publicId: string,
): Promise<StoryDetail | null> {
  // Fetch the story row with its stats, author, and age rating in one query
  const rows = await db
    .select({
      story: stories,
      stats: storyStats,
      author: users,
      ageRating: ageRatings,
    })
    .from(stories)
    .innerJoin(storyStats, eq(stories.id, storyStats.storyId))
    .innerJoin(users, eq(stories.authorId, users.id))
    .innerJoin(ageRatings, eq(stories.ageRatingId, ageRatings.id))
    .where(eq(stories.publicId, publicId))
    .limit(1)

  const row = rows[0]
  if (!row) return null

  // Fetch genres separately to avoid cartesian explosion
  const genreRows = await db
    .select({ genre: genres })
    .from(storyGenres)
    .innerJoin(genres, eq(storyGenres.genreId, genres.id))
    .where(eq(storyGenres.storyId, row.story.id))

  return {
    story: row.story,
    stats: row.stats,
    author: row.author,
    storyGenres: genreRows,
    ageRating: row.ageRating,
  }
}

// ---------------------------------------------------------------------------
// upsertStoryView — INSERT ON CONFLICT DO NOTHING, return whether inserted
// ---------------------------------------------------------------------------
export async function upsertStoryView(
  storyId: string,
  userId: string,
): Promise<boolean> {
  const result = await db
    .insert(storyViews)
    .values({ storyId, userId })
    .onConflictDoNothing()
    .returning({ id: storyViews.storyId })

  // If a row was returned, it means a new view was inserted
  return result.length > 0
}

// ---------------------------------------------------------------------------
// incrementViewCount — UPDATE story_stats
// ---------------------------------------------------------------------------
export async function incrementViewCount(storyId: string): Promise<void> {
  await db
    .update(storyStats)
    .set({ viewCount: sql`${storyStats.viewCount} + 1` })
    .where(eq(storyStats.storyId, storyId))
}

// ---------------------------------------------------------------------------
// upsertStoryViewAndIncrementCount — atomic version (spec §6.5 requires one tx)
// Returns true if a new view was recorded and view_count was incremented.
// ---------------------------------------------------------------------------
export async function upsertStoryViewAndIncrementCount(
  storyId: string,
  userId: string,
  authorId: string,
): Promise<boolean> {
  return db.transaction(async (tx) => {
    const result = await tx
      .insert(storyViews)
      .values({ storyId, userId })
      .onConflictDoNothing()
      .returning({ id: storyViews.storyId })

    const isNewView = result.length > 0

    if (isNewView && userId !== authorId) {
      await tx
        .update(storyStats)
        .set({ viewCount: sql`${storyStats.viewCount} + 1` })
        .where(eq(storyStats.storyId, storyId))
    }

    return isNewView
  })
}

// ---------------------------------------------------------------------------
// markMessagesRead — UPDATE messages SET read_by_author_at = now()
// ---------------------------------------------------------------------------
export async function markMessagesRead(
  storyId: string,
  authorId: string,
): Promise<void> {
  await db
    .update(messages)
    .set({ readByAuthorAt: new Date() })
    .where(
      and(
        eq(messages.storyId, storyId),
        sql`${messages.userId} != ${authorId}`,
        sql`${messages.readByAuthorAt} IS NULL`,
      ),
    )
}

// ---------------------------------------------------------------------------
// decrementMessageCount — UPDATE story_stats SET message_count -= 1
// ---------------------------------------------------------------------------
export async function decrementMessageCount(storyId: string): Promise<void> {
  await db
    .update(storyStats)
    .set({ messageCount: sql`${storyStats.messageCount} - 1` })
    .where(eq(storyStats.storyId, storyId))
}
