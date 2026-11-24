/**
 * Admin service — business logic for user management, report handling,
 * content moderation, and sanctions.
 *
 * Requirements: 29.2, 29.3, 17.1, 17.2, 17.5, 18.1–18.11
 */

import { db } from '../../db/index.js'
import { reports, reportStatusHistory } from '../../db/schema/reports.js'
import { eq } from 'drizzle-orm'
import { AppError, ERROR_CODES } from '../../lib/errors.js'
import { createNotification } from '../notifications/service.js'
import {
  listUsers as repoListUsers,
  getUserDetail as repoGetUserDetail,
  listReports as repoListReports,
  getReportDetail as repoGetReportDetail,
  findStoryWithDetails,
  updateStoryStatus as repoUpdateStoryStatus,
  findMessageById,
  updateMessageStatus as repoUpdateMessageStatus,
  getSummary as repoGetSummary,
  type PaginatedUsers,
  type PaginatedReports,
  type UserDetail,
  type ReportDetail,
  type StoryDetail,
  type AdminSummary,
} from './repository.js'
import * as sanctionsRepo from './sanctions-repository.js'
import type { SelectSanction } from './sanctions-repository.js'

export type { AdminSummary }

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
export interface AdminUserFilters {
  cursor?: string
  limit?: number
  search?: string
}

export interface AdminReportFilters {
  cursor?: string
  limit?: number
  status?: string
  targetType?: string
}

// ---------------------------------------------------------------------------
// Valid status transitions for reports (req 29.3)
// ---------------------------------------------------------------------------
const VALID_TRANSITIONS: Record<string, string[]> = {
  waiting: ['processing', 'done'],
  processing: ['done'],
  done: [],
}

// ---------------------------------------------------------------------------
// listUsers — req 29.2
// ---------------------------------------------------------------------------
export async function listUsers(filters: AdminUserFilters): Promise<PaginatedUsers> {
  return repoListUsers({
    cursor: filters.cursor,
    limit: filters.limit,
    search: filters.search,
  })
}

// ---------------------------------------------------------------------------
// getUserDetail — req 29.2
// ---------------------------------------------------------------------------
export async function getUserDetail(
  _adminId: string,
  targetUserId: string,
): Promise<UserDetail> {
  const detail = await repoGetUserDetail(targetUserId)

  if (!detail.user) {
    throw new AppError(ERROR_CODES.NOT_FOUND)
  }

  return detail
}

// ---------------------------------------------------------------------------
// listReports — req 29.2
// ---------------------------------------------------------------------------
export async function listReports(filters: AdminReportFilters): Promise<PaginatedReports> {
  return repoListReports({
    cursor: filters.cursor,
    limit: filters.limit,
    status: filters.status,
    targetType: filters.targetType,
  })
}

// ---------------------------------------------------------------------------
// getReportDetail — req 29.2
// ---------------------------------------------------------------------------
export async function getReportDetail(reportId: string): Promise<ReportDetail> {
  const detail = await repoGetReportDetail(reportId)

  if (!detail.report) {
    throw new AppError(ERROR_CODES.NOT_FOUND)
  }

  return detail
}

// ---------------------------------------------------------------------------
// updateReportStatus — req 29.3
// Steps:
//  1. Load report → 404 if not found
//  2. Validate transition → 409 INVALID_STATUS_TRANSITION if invalid
//  3. In transaction: update report + insert status history
//  4. Notify reporter
// ---------------------------------------------------------------------------
export async function updateReportStatus(
  adminId: string,
  reportId: string,
  newStatus: 'processing' | 'done',
): Promise<void> {
  // 1. Load report
  const detail = await repoGetReportDetail(reportId)

  if (!detail.report) {
    throw new AppError(ERROR_CODES.NOT_FOUND)
  }

  const currentStatus = detail.report.status

  // 2. Validate transition
  const allowed = VALID_TRANSITIONS[currentStatus] ?? []
  if (!allowed.includes(newStatus)) {
    throw new AppError(ERROR_CODES.INVALID_STATUS_TRANSITION)
  }

  // 3. Perform update + history insert in a real transaction
  await db.transaction(async (tx) => {
    await tx
      .update(reports)
      .set({
        status: newStatus,
        handledBy: adminId,
        updatedAt: new Date(),
      })
      .where(eq(reports.id, reportId))

    await tx.insert(reportStatusHistory).values({
      reportId,
      fromStatus: currentStatus as 'waiting' | 'processing' | 'done',
      toStatus: newStatus,
      adminId,
    })
  })

  // 4. Notify the reporter (skip self-notification handled by createNotification)
  await createNotification({
    userId: detail.report.reporterId,
    type: 'report_status_changed',
    payload: {
      report_id: reportId,
      from: currentStatus,
      to: newStatus,
      target_type: detail.report.targetType,
    },
    senderId: adminId,
  })
}

// ---------------------------------------------------------------------------
// updateStoryStatus — req 17.1
// ---------------------------------------------------------------------------
export async function updateStoryStatus(
  _adminId: string,
  storyId: string,
  status: 'active' | 'hidden' | 'removed',
): Promise<void> {
  const detail = await findStoryWithDetails(storyId)

  if (!detail) {
    throw new AppError(ERROR_CODES.NOT_FOUND)
  }

  await repoUpdateStoryStatus(storyId, status)
}

// ---------------------------------------------------------------------------
// updateMessageStatus — req 17.2
// ---------------------------------------------------------------------------
export async function updateMessageStatus(
  _adminId: string,
  messageId: string,
  status: 'active' | 'removed',
): Promise<void> {
  const message = await findMessageById(messageId)

  if (!message) {
    throw new AppError(ERROR_CODES.NOT_FOUND)
  }

  await repoUpdateMessageStatus(messageId, status)
}

// ---------------------------------------------------------------------------
// getStoryWithIdentity — req 17.5
// Admin view: real author identity, no anonymizer applied.
// ---------------------------------------------------------------------------
export async function getStoryWithIdentity(storyId: string): Promise<StoryDetail> {
  const detail = await findStoryWithDetails(storyId)

  if (!detail) {
    throw new AppError(ERROR_CODES.NOT_FOUND)
  }

  return detail
}

// ---------------------------------------------------------------------------
// getSummary — req 16.2
// ---------------------------------------------------------------------------
export async function getSummary(): Promise<AdminSummary> {
  return repoGetSummary()
}

// ---------------------------------------------------------------------------
// createSanction — req 18.1–18.6
// ---------------------------------------------------------------------------
export interface CreateSanctionInput {
  type: 'temporary' | 'permanent'
  duration_hours?: number
  reason: string
  grace_minutes: 30 | 60
}

export async function createSanction(
  adminId: string,
  targetId: string,
  input: CreateSanctionInput,
): Promise<SelectSanction> {
  // 1. Load target user → 404 NOT_FOUND if missing
  const userDetail = await repoGetUserDetail(targetId)

  if (!userDetail.user) {
    throw new AppError(ERROR_CODES.NOT_FOUND)
  }

  // 2. Cannot sanction admins — req 18.5
  if (userDetail.user.role === 'admin') {
    throw new AppError(ERROR_CODES.FORBIDDEN)
  }

  // 3. Cannot sanction yourself — req 18.5
  if (adminId === targetId) {
    throw new AppError(ERROR_CODES.FORBIDDEN)
  }

  // 4. Check for existing active/pending sanction — req 18.4
  const existing = await sanctionsRepo.findActiveSanctionByUser(targetId)
  if (existing) {
    throw new AppError(ERROR_CODES.SANCTION_EXISTS)
  }

  // 5. Validate duration for temporary sanctions — req 18.2
  if (input.type === 'temporary') {
    const hours = input.duration_hours
    if (hours === undefined || hours < 1 || hours > 8760) {
      throw new AppError(ERROR_CODES.INVALID_INPUT)
    }
  }

  // 6. Create sanction
  const sanction = await sanctionsRepo.createSanction({
    userId: targetId,
    adminId,
    type: input.type,
    reason: input.reason,
    graceMins: input.grace_minutes,
    durationHours: input.duration_hours,
  })

  // 7. Send sanction_warning notification
  await createNotification({
    userId: targetId,
    type: 'sanction_warning',
    payload: {
      reason: input.reason,
      effective_at: sanction.effectiveAt.toISOString(),
      expires_at: sanction.expiresAt?.toISOString() ?? null,
      type: input.type,
    },
    senderId: adminId,
  })

  return sanction
}

// ---------------------------------------------------------------------------
// revokeSanction — req 18.10–18.11
// ---------------------------------------------------------------------------
export async function revokeSanction(
  adminId: string,
  sanctionId: string,
): Promise<void> {
  // 1. Find sanction → 404 if missing
  const sanction = await sanctionsRepo.findSanctionById(sanctionId)

  if (!sanction) {
    throw new AppError(ERROR_CODES.NOT_FOUND)
  }

  // 2. Revoke
  await sanctionsRepo.revokeSanction(sanctionId)

  // 3. Notify sanctioned user
  await createNotification({
    userId: sanction.userId,
    type: 'sanction_revoked',
    payload: { sanction_id: sanctionId },
    senderId: adminId,
  })
}
