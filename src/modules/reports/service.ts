/**
 * Reports service — business logic for submitting content reports.
 *
 * Requirements: 15.1–15.7
 */

import { AppError, ERROR_CODES } from '../../lib/errors.js'
import * as notificationsService from '../notifications/service.js'
import {
  createReport as repoCreateReport,
  findReportByReporterAndTarget,
  countDailyReports,
  findStoryById,
  findMessageById,
  type SelectReport,
} from './repository.js'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
export interface ReportReason {
  code: string
  label: string
}

export interface CreateReportInput {
  target_type: 'story' | 'message'
  target_id: string
  reasons: string[]
  note?: string
}

export type Report = SelectReport

// ---------------------------------------------------------------------------
// getReportReasons — Req 15.7: return the 8 canonical reason codes
// ---------------------------------------------------------------------------
export function getReportReasons(): ReportReason[] {
  return [
    { code: 'spam', label: 'Spam' },
    { code: 'adult_content', label: 'Konten Dewasa' },
    { code: 'hate_speech', label: 'Ujaran Kebencian' },
    { code: 'violence', label: 'Kekerasan' },
    { code: 'harassment', label: 'Pelecehan' },
    { code: 'plagiarism', label: 'Plagiarisme' },
    { code: 'personal_data', label: 'Data Pribadi' },
    { code: 'other', label: 'Lainnya' },
  ]
}

// ---------------------------------------------------------------------------
// createReport — Req 15.1–15.6
// ---------------------------------------------------------------------------
export async function createReport(
  userId: string,
  input: CreateReportInput,
): Promise<Report> {
  // 1. Validate target exists
  if (input.target_type === 'story') {
    const story = await findStoryById(input.target_id)
    if (!story) {
      throw new AppError(ERROR_CODES.NOT_FOUND)
    }

    // 2. Prevent self-report — Req 15.2
    if (story.authorId === userId) {
      throw new AppError(ERROR_CODES.SELF_REPORT)
    }
  } else {
    const message = await findMessageById(input.target_id)
    if (!message) {
      throw new AppError(ERROR_CODES.NOT_FOUND)
    }

    // 2. Prevent self-report — Req 15.2
    if (message.userId === userId) {
      throw new AppError(ERROR_CODES.SELF_REPORT)
    }
  }

  // 3. Prevent duplicate report — Req 15.3
  const existing = await findReportByReporterAndTarget(
    userId,
    input.target_type,
    input.target_id,
  )
  if (existing) {
    throw new AppError(ERROR_CODES.DUPLICATE_REPORT)
  }

  // 4. Validate 'other' reason requires a note — Req 15.4
  if (
    input.reasons.includes('other') &&
    (!input.note || input.note.trim() === '')
  ) {
    throw new AppError({
      ...ERROR_CODES.INVALID_INPUT,
      message: "Note is required when 'other' is selected",
    })
  }

  // 5. Rate limit: max 10 reports per day — Req 15.5
  const dailyCount = await countDailyReports(userId)
  if (dailyCount >= 10) {
    throw new AppError(ERROR_CODES.RATE_LIMIT_EXCEEDED)
  }

  // 6. Create the report
  const report = await repoCreateReport({
    reporterId: userId,
    targetType: input.target_type,
    targetId: input.target_id,
    reasons: input.reasons,
    note: input.note,
  })

  // 7. Notify all admins — Req 15.6
  await notificationsService.createNotificationsForAllAdmins({
    type: 'report_received',
    payload: {
      report_id: report.id,
      target_type: input.target_type,
      reasons: input.reasons,
    },
    senderId: userId,
  })

  return report
}
