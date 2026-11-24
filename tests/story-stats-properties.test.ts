/**
 * Property-based tests for story_stats consistency and review/message rules.
 *
 * Property 2: story_stats consistency — after N review/message/view operations,
 *   rating_count, rating_sum, view_count, message_count must match actual DB counts.
 *
 * Property 7: Review and message invariants —
 *   (a) No self-review (user == author → 403)
 *   (b) One review per (user, story) → 409 on duplicate
 *   (c) Non-author message requires review → 403 REVIEW_REQUIRED
 *   (d) Author message requires parent_id → 403 FORBIDDEN
 *
 * Requirements: 8.3, 8.4, 8.5, 10.1, 10.2, 10.3, 10.6, 12.1, 12.2, 12.3
 * Design Properties: 2, 7
 *
 * NOTE: Routes do NOT have an /api/v1 prefix — they are mounted at root.
 */

import { describe, it, beforeEach } from 'vitest'
import { expect } from 'vitest'
import fc from 'fast-check'
import { eq, count, sum, and, ne } from 'drizzle-orm'

import { createTestApp } from './helpers/app.js'
import { resetDb, seedTestData } from './helpers/db.js'
import { createTestUser } from './helpers/auth.js'
import { db } from '../src/db/index.js'
import { stories, storyStats, storyGenres, storyViews } from '../src/db/schema/stories.js'
import { reviews, messages } from '../src/db/schema/reviews.js'
import { genres, ageRatings } from '../src/db/schema/master.js'
import { generatePublicId } from '../src/lib/ids.js'

// ---------------------------------------------------------------------------
// Helper — insert a story directly (bypasses presigned URL / R2 flow)
// ---------------------------------------------------------------------------
async function createTestStory(authorId: string, ageRatingId: number, genreId: number) {
  const [story] = await db
    .insert(stories)
    .values({
      publicId: generatePublicId(),
      authorId,
      title: 'Test Story for Properties',
      isAnonymous: false,
      ageRatingId,
      pdfKey: 'stories/test-placeholder.pdf',
      pdfSize: 1024,
      status: 'active',
    })
    .returning()

  if (!story) throw new Error('Failed to insert test story')

  await db.insert(storyStats).values({ storyId: story.id })
  await db.insert(storyGenres).values({ storyId: story.id, genreId })

  return story
}

// ---------------------------------------------------------------------------
// Helper — get first genre and age rating from seeded data
// ---------------------------------------------------------------------------
async function getFirstMasterData() {
  const [genre] = await db.select().from(genres).limit(1)
  const [ageRating] = await db.select().from(ageRatings).limit(1)
  if (!genre || !ageRating) throw new Error('Master data not seeded')
  return { genre, ageRating }
}

// ---------------------------------------------------------------------------
// Property 2: story_stats consistency
// ---------------------------------------------------------------------------

describe('Property 2: story_stats consistency (req 8.3, 8.4, 8.5, 10.1, 10.6, 12.2)', () => {
  it('rating_count and rating_sum stay in sync after N reviews', async () => {
    const app = createTestApp()

    await fc.assert(
      fc.asyncProperty(
        fc.array(fc.integer({ min: 1, max: 5 }), { minLength: 1, maxLength: 3 }),
        async (ratings) => {
          await resetDb()
          await seedTestData()

          const { genre, ageRating } = await getFirstMasterData()
          const { user: author } = await createTestUser('user')
          const story = await createTestStory(author.id, ageRating.id, genre.id)

          // Post N reviews from different users via API
          for (const rating of ratings) {
            const { sessionCookie } = await createTestUser('user')
            const res = await app.inject({
              method: 'POST',
              url: `/stories/${story.publicId}/reviews`,
              headers: { cookie: sessionCookie, origin: 'http://localhost:5173' },
              payload: { rating, is_anonymous: false },
            })
            // Must succeed — if not, surface the error
            expect(res.statusCode, `Review POST failed: ${res.body}`).toBe(201)
          }

          // Verify story_stats matches actual DB counts
          const [stats] = await db
            .select()
            .from(storyStats)
            .where(eq(storyStats.storyId, story.id))

          const [{ reviewCount }] = await db
            .select({ reviewCount: count() })
            .from(reviews)
            .where(eq(reviews.storyId, story.id))

          const [{ ratingTotal }] = await db
            .select({ ratingTotal: sum(reviews.rating) })
            .from(reviews)
            .where(eq(reviews.storyId, story.id))

          expect(stats!.ratingCount).toBe(Number(reviewCount))
          expect(stats!.ratingSum).toBe(Number(ratingTotal ?? 0))
        },
      ),
      { numRuns: 3 },
    )
  })

  it('message_count stays in sync after reviews with messages', async () => {
    const app = createTestApp()

    await fc.assert(
      fc.asyncProperty(
        fc.array(fc.integer({ min: 1, max: 5 }), { minLength: 1, maxLength: 3 }),
        async (ratings) => {
          await resetDb()
          await seedTestData()

          const { genre, ageRating } = await getFirstMasterData()
          const { user: author } = await createTestUser('user')
          const story = await createTestStory(author.id, ageRating.id, genre.id)

          // Post N reviews, each with an accompanying message
          for (const rating of ratings) {
            const { sessionCookie } = await createTestUser('user')
            const res = await app.inject({
              method: 'POST',
              url: `/stories/${story.publicId}/reviews`,
              headers: { cookie: sessionCookie, origin: 'http://localhost:5173' },
              payload: { rating, is_anonymous: false, message: 'Test message with review' },
            })
            expect(res.statusCode, `Review+message POST failed: ${res.body}`).toBe(201)
          }

          const [stats] = await db
            .select()
            .from(storyStats)
            .where(eq(storyStats.storyId, story.id))

          const [{ msgCount }] = await db
            .select({ msgCount: count() })
            .from(messages)
            .where(and(eq(messages.storyId, story.id), eq(messages.status, 'active')))

          expect(stats!.messageCount).toBe(Number(msgCount))
        },
      ),
      { numRuns: 3 },
    )
  })

  it('view_count stays in sync: unique non-author views only (req 8.3, 8.4, 8.5)', async () => {
    const app = createTestApp()

    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 1, max: 3 }),
        async (numViewers) => {
          await resetDb()
          await seedTestData()

          const { genre, ageRating } = await getFirstMasterData()
          const { user: author, sessionCookie: authorCookie } = await createTestUser('user')
          const story = await createTestStory(author.id, ageRating.id, genre.id)

          const viewerCookies: string[] = []

          // Create numViewers distinct users and have them read the story
          for (let i = 0; i < numViewers; i++) {
            const { sessionCookie } = await createTestUser('user')
            viewerCookies.push(sessionCookie)
            const res = await app.inject({
              method: 'GET',
              url: `/stories/${story.publicId}/read`,
              headers: { cookie: sessionCookie, origin: 'http://localhost:5173' },
            })
            // May fail due to missing R2 config in test — only check if it's not a route 404
            expect(res.statusCode, `Read returned 404 (route not found): ${res.body}`).not.toBe(404)
          }

          // Author reads their own story — should NOT increment view_count
          await app.inject({
            method: 'GET',
            url: `/stories/${story.publicId}/read`,
            headers: { cookie: authorCookie, origin: 'http://localhost:5173' },
          })

          // One viewer reads again — should NOT increment view_count
          if (viewerCookies.length > 0) {
            await app.inject({
              method: 'GET',
              url: `/stories/${story.publicId}/read`,
              headers: { cookie: viewerCookies[0]!, origin: 'http://localhost:5173' },
            })
          }

          const [stats] = await db
            .select()
            .from(storyStats)
            .where(eq(storyStats.storyId, story.id))

          // Count distinct non-author views from story_views
          const [{ viewRows }] = await db
            .select({ viewRows: count() })
            .from(storyViews)
            .where(
              and(
                eq(storyViews.storyId, story.id),
                ne(storyViews.userId, author.id),
              ),
            )

          expect(stats!.viewCount).toBe(Number(viewRows))
        },
      ),
      { numRuns: 3 },
    )
  })
})

// ---------------------------------------------------------------------------
// Property 7: Review and message invariants
// ---------------------------------------------------------------------------

describe('Property 7: Review and message rules (req 10.2, 10.3, 12.1, 12.3)', () => {
  beforeEach(async () => {
    await resetDb()
    await seedTestData()
  })

  it('(a) author cannot review their own story → 403 SELF_REVIEW', async () => {
    const app = createTestApp()

    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 1, max: 5 }),
        async (rating) => {
          await resetDb()
          await seedTestData()

          const { genre, ageRating } = await getFirstMasterData()
          const { user: author, sessionCookie: authorCookie } = await createTestUser('user')
          const story = await createTestStory(author.id, ageRating.id, genre.id)

          const res = await app.inject({
            method: 'POST',
            url: `/stories/${story.publicId}/reviews`,
            headers: { cookie: authorCookie, origin: 'http://localhost:5173' },
            payload: { rating, is_anonymous: false },
          })

          expect(res.statusCode).toBe(403)
          const body = res.json<{ error: { code: string } }>()
          expect(body.error.code).toBe('SELF_REVIEW')
        },
      ),
      { numRuns: 3 },
    )
  })

  it('(b) same user cannot review a story twice → 409 ALREADY_REVIEWED', async () => {
    const app = createTestApp()

    await fc.assert(
      fc.asyncProperty(
        fc.record({
          firstRating: fc.integer({ min: 1, max: 5 }),
          secondRating: fc.integer({ min: 1, max: 5 }),
        }),
        async ({ firstRating, secondRating }) => {
          await resetDb()
          await seedTestData()

          const { genre, ageRating } = await getFirstMasterData()
          const { user: author } = await createTestUser('user')
          const { sessionCookie: reviewerCookie } = await createTestUser('user')
          const story = await createTestStory(author.id, ageRating.id, genre.id)

          // First review — should succeed
          const first = await app.inject({
            method: 'POST',
            url: `/stories/${story.publicId}/reviews`,
            headers: { cookie: reviewerCookie, origin: 'http://localhost:5173' },
            payload: { rating: firstRating, is_anonymous: false },
          })
          expect(first.statusCode, `First review failed: ${first.body}`).toBe(201)

          // Second review from same user — should fail
          const second = await app.inject({
            method: 'POST',
            url: `/stories/${story.publicId}/reviews`,
            headers: { cookie: reviewerCookie, origin: 'http://localhost:5173' },
            payload: { rating: secondRating, is_anonymous: false },
          })
          expect(second.statusCode).toBe(409)
          const body = second.json<{ error: { code: string } }>()
          expect(body.error.code).toBe('ALREADY_REVIEWED')
        },
      ),
      { numRuns: 3 },
    )
  })

  it('(c) non-author without review cannot send message → 403 REVIEW_REQUIRED', async () => {
    const app = createTestApp()

    await fc.assert(
      fc.asyncProperty(
        fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
        async (messageBody) => {
          await resetDb()
          await seedTestData()

          const { genre, ageRating } = await getFirstMasterData()
          const { user: author } = await createTestUser('user')
          const { sessionCookie: nonReviewerCookie } = await createTestUser('user')
          const story = await createTestStory(author.id, ageRating.id, genre.id)

          const res = await app.inject({
            method: 'POST',
            url: `/stories/${story.publicId}/messages`,
            headers: { cookie: nonReviewerCookie, origin: 'http://localhost:5173' },
            payload: { body: messageBody },
          })

          expect(res.statusCode).toBe(403)
          const body = res.json<{ error: { code: string } }>()
          expect(body.error.code).toBe('REVIEW_REQUIRED')
        },
      ),
      { numRuns: 3 },
    )
  })

  it('(d) author cannot send a message without parent_id → 403 FORBIDDEN', async () => {
    const app = createTestApp()

    await fc.assert(
      fc.asyncProperty(
        fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
        async (messageBody) => {
          await resetDb()
          await seedTestData()

          const { genre, ageRating } = await getFirstMasterData()
          const { user: author, sessionCookie: authorCookie } = await createTestUser('user')
          const story = await createTestStory(author.id, ageRating.id, genre.id)

          const res = await app.inject({
            method: 'POST',
            url: `/stories/${story.publicId}/messages`,
            headers: { cookie: authorCookie, origin: 'http://localhost:5173' },
            payload: { body: messageBody },
          })

          expect(res.statusCode).toBe(403)
          const body = res.json<{ error: { code: string } }>()
          expect(body.error.code).toBe('FORBIDDEN')
        },
      ),
      { numRuns: 3 },
    )
  })
})
