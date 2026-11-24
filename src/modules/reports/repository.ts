/**
 * Reports repository — Drizzle queries for creating and querying reports.
 *
 * Requirements: 15.1–15.5
 */

import { and, count, eq, gte } from 'drizzle-orm'
import { db } from '../../db/index.js'
import { reports } from '../../db/schema/reports.js'
import { stories } from '../../db/schema/stories.js'
import { messages } from '../../db/schema/reviews.js'

// ---------------------------------------------------------------------------
// Inferred types
// ---------------------------------------------------------------------------
export type SelectReport = typeof reports.$inferSelect
export type SelectStory = typeof stories.$inferSelect
export type SelectMessage = typeof messages.$inferSelect

// ---------------------------------------------------------------------------
// createReport — INSERT a new report with status=waiting
// ---------------------------------------------------------------------------
export interface CreateReportInput {
  reporterId: string
  targetType: 'story' | 'message'
  targetId: string
  reasons: string[]
  note?: string
}

export async function createReport(
  input: CreateReportInput,
): Promise<SelectReport> {
  const [report] = await db
    .insert(reports)
    .values({
      reporterId: input.reporterId,
      targetType: input.targetType,
      targetId: input.targetId,
      reasons: input.reasons,
      note: input.note ?? null,
      status: 'waiting',
    })
    .returning()

  if (!report) {
    throw new Error('Failed to create report')
  }

  return report
}

// ---------------------------------------------------------------------------
// findReportByReporterAndTarget — check for duplicate report
// ---------------------------------------------------------------------------
export async function findReportByReporterAndTarget(
  reporterId: string,
  targetType: string,
  targetId: string,
): Promise<SelectReport | undefined> {
  return db.query.reports.findFirst({
    where: and(
      eq(reports.reporterId, reporterId),
      eq(reports.targetType, targetType as 'story' | 'message'),
      eq(reports.targetId, targetId),
    ),
  })
}

// ---------------------------------------------------------------------------
// countDailyReports — count reports filed by a user today (for rate limiting)
// ---------------------------------------------------------------------------
export async function countDailyReports(reporterId: string): Promise<number> {
  const startOfDay = new Date()
  startOfDay.setHours(0, 0, 0, 0)

  const result = await db
    .select({ value: count() })
    .from(reports)
    .where(
      and(
        eq(reports.reporterId, reporterId),
        gte(reports.createdAt, startOfDay),
      ),
    )

  return result[0]?.value ?? 0
}

// ---------------------------------------------------------------------------
// findStoryById — validate that a story target exists
// ---------------------------------------------------------------------------
export async function findStoryById(
  id: string,
): Promise<SelectStory | undefined> {
  return db.query.stories.findFirst({
    where: eq(stories.id, id),
  })
}

// ---------------------------------------------------------------------------
// findMessageById — validate that a message target exists
// ---------------------------------------------------------------------------
export async function findMessageById(
  id: string,
): Promise<SelectMessage | undefined> {
  return db.query.messages.findFirst({
    where: eq(messages.id, id),
  })
}
