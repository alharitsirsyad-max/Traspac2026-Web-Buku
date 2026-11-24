/**
 * Admin repository — Drizzle queries for admin user management and report handling.
 *
 * Requirements: 29.1–29.5, 17.1, 17.2, 17.5
 */

import { and, count, desc, eq, gt, ilike, isNull, lt, or } from 'drizzle-orm'
import { db } from '../../db/index.js'
import { users } from '../../db/schema/users.js'
import { userSanctions } from '../../db/schema/sanctions.js'
import { reports, reportStatusHistory } from '../../db/schema/reports.js'
import { stories, storyStats, storyGenres } from '../../db/schema/stories.js'
import { messages } from '../../db/schema/reviews.js'
import { ageRatings, genres } from '../../db/schema/master.js'
import { decodeCursor, encodeCursor } from '../../lib/cursor.js'

// ---------------------------------------------------------------------------
// Inferred types
// ---------------------------------------------------------------------------
export type SelectUser = typeof users.$inferSelect
export type SelectSanction = typeof userSanctions.$inferSelect
export type SelectReport = typeof reports.$inferSelect
export type SelectReportStatusHistory = typeof reportStatusHistory.$inferSelect

// ---------------------------------------------------------------------------
// listUsers — cursor-paginated, optional search on email/displayName
// Cursor encodes created_at ISO timestamp.
// ---------------------------------------------------------------------------
export interface ListUsersOptions {
  cursor?: string
  limit?: number
  search?: string
}

export interface PaginatedUsers {
  users: SelectUser[]
  nextCursor: string | null
}

export async function listUsers(opts: ListUsersOptions): Promise<PaginatedUsers> {
  const pageSize = Math.min(opts.limit ?? 20, 50)
  const conditions = []

  if (opts.cursor) {
    const decoded = decodeCursor(opts.cursor)
    conditions.push(lt(users.createdAt, new Date(decoded)))
  }

  if (opts.search && opts.search.length > 0) {
    const pattern = `%${opts.search}%`
    conditions.push(
      or(
        ilike(users.email, pattern),
        ilike(users.displayName, pattern),
      ),
    )
  }

  const rows = await db
    .select()
    .from(users)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(users.createdAt))
    .limit(pageSize + 1)

  const hasMore = rows.length > pageSize
  const pageRows = hasMore ? rows.slice(0, pageSize) : rows

  let nextCursor: string | null = null
  if (hasMore && pageRows.length > 0) {
    const last = pageRows[pageRows.length - 1]
    if (last) nextCursor = encodeCursor(last.createdAt)
  }

  return { users: pageRows, nextCursor }
}

// ---------------------------------------------------------------------------
// getUserDetail — user + sanctions + story count + report count
// ---------------------------------------------------------------------------
export interface UserDetail {
  user: SelectUser | undefined
  sanctions: SelectSanction[]
  storyCount: number
  reportCount: number
}

export async function getUserDetail(userId: string): Promise<UserDetail> {
  const user = await db.query.users.findFirst({
    where: eq(users.id, userId),
  })

  if (!user) {
    return { user: undefined, sanctions: [], storyCount: 0, reportCount: 0 }
  }

  const [sanctions, storyCountResult, reportCountResult] = await Promise.all([
    db.query.userSanctions.findMany({
      where: eq(userSanctions.userId, userId),
      orderBy: desc(userSanctions.effectiveAt),
    }),
    db
      .select({ count: count() })
      .from(stories)
      .where(eq(stories.authorId, userId)),
    db
      .select({ count: count() })
      .from(reports)
      .where(eq(reports.reporterId, userId)),
  ])

  return {
    user,
    sanctions,
    storyCount: storyCountResult[0]?.count ?? 0,
    reportCount: reportCountResult[0]?.count ?? 0,
  }
}

// ---------------------------------------------------------------------------
// listReports — cursor-paginated, optional status/targetType filter
// Cursor encodes created_at ISO timestamp.
// ---------------------------------------------------------------------------
export interface ListReportsOptions {
  cursor?: string
  limit?: number
  status?: string
  targetType?: string
}

export interface PaginatedReports {
  reports: SelectReport[]
  nextCursor: string | null
}

export async function listReports(opts: ListReportsOptions): Promise<PaginatedReports> {
  const pageSize = Math.min(opts.limit ?? 20, 50)
  const conditions = []

  if (opts.cursor) {
    const decoded = decodeCursor(opts.cursor)
    conditions.push(lt(reports.createdAt, new Date(decoded)))
  }

  if (opts.status) {
    conditions.push(eq(reports.status, opts.status as 'waiting' | 'processing' | 'done'))
  }

  if (opts.targetType) {
    conditions.push(eq(reports.targetType, opts.targetType as 'story' | 'message'))
  }

  const rows = await db
    .select()
    .from(reports)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(reports.createdAt))
    .limit(pageSize + 1)

  const hasMore = rows.length > pageSize
  const pageRows = hasMore ? rows.slice(0, pageSize) : rows

  let nextCursor: string | null = null
  if (hasMore && pageRows.length > 0) {
    const last = pageRows[pageRows.length - 1]
    if (last) nextCursor = encodeCursor(last.createdAt)
  }

  return { reports: pageRows, nextCursor }
}

// ---------------------------------------------------------------------------
// getReportDetail — report + reporter + status history
// ---------------------------------------------------------------------------
export interface ReportDetail {
  report: SelectReport | undefined
  reporter: SelectUser | undefined
  history: SelectReportStatusHistory[]
}

export async function getReportDetail(reportId: string): Promise<ReportDetail> {
  const report = await db.query.reports.findFirst({
    where: eq(reports.id, reportId),
  })

  if (!report) {
    return { report: undefined, reporter: undefined, history: [] }
  }

  const [reporter, history] = await Promise.all([
    db.query.users.findFirst({
      where: eq(users.id, report.reporterId),
    }),
    db.query.reportStatusHistory.findMany({
      where: eq(reportStatusHistory.reportId, reportId),
      orderBy: desc(reportStatusHistory.createdAt),
    }),
  ])

  return { report, reporter, history }
}

// ---------------------------------------------------------------------------
// updateReportStatus — UPDATE reports SET status, updated_at
// ---------------------------------------------------------------------------
export async function updateReportStatus(
  reportId: string,
  status: string,
  handledBy: string,
): Promise<void> {
  await db
    .update(reports)
    .set({
      status: status as 'waiting' | 'processing' | 'done',
      handledBy,
      updatedAt: new Date(),
    })
    .where(eq(reports.id, reportId))
}

// ---------------------------------------------------------------------------
// insertReportStatusHistory — INSERT into report_status_history
// ---------------------------------------------------------------------------
export interface InsertHistoryInput {
  reportId: string
  fromStatus: string
  toStatus: string
  adminId: string
}

export async function insertReportStatusHistory(
  input: InsertHistoryInput,
): Promise<void> {
  await db.insert(reportStatusHistory).values({
    reportId: input.reportId,
    fromStatus: input.fromStatus as 'waiting' | 'processing' | 'done',
    toStatus: input.toStatus as 'waiting' | 'processing' | 'done',
    adminId: input.adminId,
  })
}

// ---------------------------------------------------------------------------
// StoryDetail — for admin content moderation (req 17.5)
// ---------------------------------------------------------------------------
export interface StoryDetail {
  story: typeof stories.$inferSelect
  author: SelectUser
  stats: typeof storyStats.$inferSelect | null
  genres: string[]
  ageRating: typeof ageRatings.$inferSelect | null
}

// ---------------------------------------------------------------------------
// findStoryWithDetails — JOIN stories + users (author) + story_stats + genres + age_rating
// Returns undefined if story not found.
// ---------------------------------------------------------------------------
export async function findStoryWithDetails(storyId: string): Promise<StoryDetail | undefined> {
  const story = await db.query.stories.findFirst({
    where: eq(stories.id, storyId),
  })

  if (!story) return undefined

  const [author, stats, storyGenreRows, ageRating] = await Promise.all([
    db.query.users.findFirst({ where: eq(users.id, story.authorId) }),
    db.query.storyStats.findFirst({ where: eq(storyStats.storyId, storyId) }),
    db
      .select({ genreId: storyGenres.genreId, name: genres.name })
      .from(storyGenres)
      .innerJoin(genres, eq(storyGenres.genreId, genres.id))
      .where(eq(storyGenres.storyId, storyId)),
    db.query.ageRatings.findFirst({ where: eq(ageRatings.id, story.ageRatingId) }),
  ])

  if (!author) return undefined

  return {
    story,
    author,
    stats: stats ?? null,
    genres: storyGenreRows.map((r) => r.name),
    ageRating: ageRating ?? null,
  }
}

// ---------------------------------------------------------------------------
// updateStoryStatus — UPDATE stories SET status WHERE id
// ---------------------------------------------------------------------------
export async function updateStoryStatus(
  storyId: string,
  status: 'active' | 'hidden' | 'removed',
): Promise<void> {
  await db.update(stories).set({ status }).where(eq(stories.id, storyId))
}

// ---------------------------------------------------------------------------
// findMessageById — look up a message by id
// ---------------------------------------------------------------------------
export async function findMessageById(
  messageId: string,
): Promise<typeof messages.$inferSelect | undefined> {
  return db.query.messages.findFirst({ where: eq(messages.id, messageId) })
}

// ---------------------------------------------------------------------------
// updateMessageStatus — UPDATE messages SET status WHERE id
// ---------------------------------------------------------------------------
export async function updateMessageStatus(
  messageId: string,
  status: 'active' | 'removed',
): Promise<void> {
  await db.update(messages).set({ status }).where(eq(messages.id, messageId))
}

// ---------------------------------------------------------------------------
// getSummary — counts for admin dashboard (req 16.2)
// Returns:
//   - pending_reports: reports with status 'waiting'
//   - processing_reports: reports with status 'processing'
//   - blocked_users: active/pending sanctions (not revoked + not expired)
// ---------------------------------------------------------------------------
export interface AdminSummary {
  pending_reports: number
  processing_reports: number
  blocked_users: number
}

export async function getSummary(): Promise<AdminSummary> {
  const now = new Date()

  const [pendingResult, processingResult, blockedResult] = await Promise.all([
    db.select({ count: count() }).from(reports).where(eq(reports.status, 'waiting')),
    db.select({ count: count() }).from(reports).where(eq(reports.status, 'processing')),
    db
      .select({ count: count() })
      .from(userSanctions)
      .where(
        and(
          isNull(userSanctions.revokedAt),
          lt(userSanctions.effectiveAt, now),
          or(isNull(userSanctions.expiresAt), gt(userSanctions.expiresAt, now)),
        ),
      ),
  ])

  return {
    pending_reports: pendingResult[0]?.count ?? 0,
    processing_reports: processingResult[0]?.count ?? 0,
    blocked_users: blockedResult[0]?.count ?? 0,
  }
}
