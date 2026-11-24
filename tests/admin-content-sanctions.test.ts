/**
 * Unit tests for admin content moderation and sanctions service.
 *
 * Uses mocks for repository and DB — no real database required.
 *
 * Requirements: 17.1, 17.2, 17.5, 18.1–18.11
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { AppError, ERROR_CODES } from '../src/lib/errors.js'

// ---------------------------------------------------------------------------
// Mock dependencies
// ---------------------------------------------------------------------------

vi.mock('../src/modules/admin/repository.js', () => ({
  listUsers: vi.fn(),
  getUserDetail: vi.fn(),
  listReports: vi.fn(),
  getReportDetail: vi.fn(),
  updateReportStatus: vi.fn(),
  insertReportStatusHistory: vi.fn(),
  findStoryWithDetails: vi.fn(),
  updateStoryStatus: vi.fn(),
  findMessageById: vi.fn(),
  updateMessageStatus: vi.fn(),
}))

vi.mock('../src/modules/admin/sanctions-repository.js', () => ({
  createSanction: vi.fn(),
  findActiveSanctionByUser: vi.fn(),
  revokeSanction: vi.fn(),
  findSanctionById: vi.fn(),
}))

vi.mock('../src/modules/notifications/service.js', () => ({
  createNotification: vi.fn().mockResolvedValue(undefined),
}))

vi.mock('../src/db/index.js', () => ({
  db: {
    transaction: vi.fn(),
  },
}))

// ---------------------------------------------------------------------------
// Imports after mocks
// ---------------------------------------------------------------------------
import {
  updateStoryStatus,
  updateMessageStatus,
  getStoryWithIdentity,
  createSanction,
  revokeSanction,
} from '../src/modules/admin/service.js'
import * as repo from '../src/modules/admin/repository.js'
import * as sanctionsRepo from '../src/modules/admin/sanctions-repository.js'
import * as notificationsService from '../src/modules/notifications/service.js'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeUser(overrides: Partial<{
  id: string; role: 'user' | 'admin'; email: string; displayName: string
}> = {}) {
  return {
    id: 'user-id',
    role: 'user' as 'user' | 'admin',
    email: 'user@example.com',
    displayName: 'Test User',
    passwordHash: null,
    googleId: null,
    emailVerifiedAt: new Date(),
    bio: '',
    avatarKey: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  }
}

function makeStory(overrides: Partial<{ id: string; authorId: string; status: string }> = {}) {
  return {
    id: 'story-id',
    publicId: 'abc123',
    authorId: 'author-id',
    title: 'Test Story',
    isAnonymous: false,
    ageRatingId: 1,
    pdfKey: 'stories/test.pdf',
    pdfSize: 1024,
    status: 'active' as 'active' | 'hidden' | 'removed',
    createdAt: new Date(),
    ...overrides,
  }
}

function makeStoryDetail(overrides: Partial<{ id: string; authorId: string }> = {}) {
  return {
    story: makeStory(overrides),
    author: makeUser({ id: overrides.authorId ?? 'author-id' }),
    stats: null,
    genres: ['Fiction'],
    ageRating: { id: 1, label: 'All Ages', sortOrder: 1 },
  }
}

function makeMessage(overrides: Partial<{ id: string; status: string }> = {}) {
  return {
    id: 'msg-id',
    storyId: 'story-id',
    userId: 'user-id',
    parentId: null,
    body: 'Hello',
    isAnonymous: false,
    readByAuthorAt: null,
    status: 'active' as 'active' | 'removed',
    createdAt: new Date(),
    ...overrides,
  }
}

function makeSanction(overrides: Partial<{
  id: string; userId: string; adminId: string; type: string; revokedAt: Date | null
}> = {}) {
  return {
    id: 'sanction-id',
    userId: 'target-user-id',
    adminId: 'admin-id',
    type: 'temporary' as 'temporary' | 'permanent',
    reason: 'Violation of terms',
    notifiedAt: new Date(),
    effectiveAt: new Date(Date.now() + 30 * 60 * 1000),
    expiresAt: new Date(Date.now() + 30 * 60 * 1000 + 24 * 60 * 60 * 1000),
    revokedAt: null,
    ...overrides,
  }
}

// ---------------------------------------------------------------------------
// updateStoryStatus — req 17.1
// ---------------------------------------------------------------------------

describe('updateStoryStatus', () => {
  beforeEach(() => { vi.clearAllMocks() })

  it('throws NOT_FOUND when story does not exist', async () => {
    vi.mocked(repo.findStoryWithDetails).mockResolvedValue(undefined)

    await expect(
      updateStoryStatus('admin-id', 'no-story', 'hidden'),
    ).rejects.toMatchObject({ code: ERROR_CODES.NOT_FOUND.code, statusCode: 404 })
  })

  it('calls updateStoryStatus with correct args when story exists', async () => {
    vi.mocked(repo.findStoryWithDetails).mockResolvedValue(makeStoryDetail())
    vi.mocked(repo.updateStoryStatus).mockResolvedValue(undefined)

    await updateStoryStatus('admin-id', 'story-id', 'hidden')

    expect(repo.updateStoryStatus).toHaveBeenCalledWith('story-id', 'hidden')
  })

  it('can set status to removed', async () => {
    vi.mocked(repo.findStoryWithDetails).mockResolvedValue(makeStoryDetail())
    vi.mocked(repo.updateStoryStatus).mockResolvedValue(undefined)

    await updateStoryStatus('admin-id', 'story-id', 'removed')

    expect(repo.updateStoryStatus).toHaveBeenCalledWith('story-id', 'removed')
  })

  it('can set status back to active', async () => {
    vi.mocked(repo.findStoryWithDetails).mockResolvedValue(makeStoryDetail())
    vi.mocked(repo.updateStoryStatus).mockResolvedValue(undefined)

    await updateStoryStatus('admin-id', 'story-id', 'active')

    expect(repo.updateStoryStatus).toHaveBeenCalledWith('story-id', 'active')
  })
})

// ---------------------------------------------------------------------------
// updateMessageStatus — req 17.2
// ---------------------------------------------------------------------------

describe('updateMessageStatus', () => {
  beforeEach(() => { vi.clearAllMocks() })

  it('throws NOT_FOUND when message does not exist', async () => {
    vi.mocked(repo.findMessageById).mockResolvedValue(undefined)

    await expect(
      updateMessageStatus('admin-id', 'no-msg', 'removed'),
    ).rejects.toMatchObject({ code: ERROR_CODES.NOT_FOUND.code, statusCode: 404 })
  })

  it('calls updateMessageStatus with correct args when message exists', async () => {
    vi.mocked(repo.findMessageById).mockResolvedValue(makeMessage())
    vi.mocked(repo.updateMessageStatus).mockResolvedValue(undefined)

    await updateMessageStatus('admin-id', 'msg-id', 'removed')

    expect(repo.updateMessageStatus).toHaveBeenCalledWith('msg-id', 'removed')
  })

  it('can restore message to active', async () => {
    vi.mocked(repo.findMessageById).mockResolvedValue(makeMessage({ status: 'removed' }))
    vi.mocked(repo.updateMessageStatus).mockResolvedValue(undefined)

    await updateMessageStatus('admin-id', 'msg-id', 'active')

    expect(repo.updateMessageStatus).toHaveBeenCalledWith('msg-id', 'active')
  })
})

// ---------------------------------------------------------------------------
// getStoryWithIdentity — req 17.5
// ---------------------------------------------------------------------------

describe('getStoryWithIdentity', () => {
  beforeEach(() => { vi.clearAllMocks() })

  it('throws NOT_FOUND when story does not exist', async () => {
    vi.mocked(repo.findStoryWithDetails).mockResolvedValue(undefined)

    await expect(getStoryWithIdentity('no-story')).rejects.toMatchObject({
      code: ERROR_CODES.NOT_FOUND.code,
      statusCode: 404,
    })
  })

  it('returns the story detail with real author identity when story exists', async () => {
    const detail = makeStoryDetail({ authorId: 'real-author-id' })
    vi.mocked(repo.findStoryWithDetails).mockResolvedValue(detail)

    const result = await getStoryWithIdentity('story-id')

    // Admin sees real identity — author.id is not anonymized
    expect(result.author.id).toBe('real-author-id')
    expect(result.story.id).toBe('story-id')
    expect(result).toBe(detail)
  })
})

// ---------------------------------------------------------------------------
// createSanction — req 18.1–18.6
// ---------------------------------------------------------------------------

describe('createSanction', () => {
  const ADMIN_ID = 'admin-user-id'
  const TARGET_ID = 'target-user-id'

  beforeEach(() => { vi.clearAllMocks() })

  it('throws NOT_FOUND when target user does not exist (req 18.1)', async () => {
    vi.mocked(repo.getUserDetail).mockResolvedValue({
      user: undefined,
      sanctions: [],
      storyCount: 0,
      reportCount: 0,
    })

    await expect(
      createSanction(ADMIN_ID, TARGET_ID, {
        type: 'temporary',
        duration_hours: 24,
        reason: 'Test reason long enough',
        grace_minutes: 30,
      }),
    ).rejects.toMatchObject({ code: ERROR_CODES.NOT_FOUND.code, statusCode: 404 })
  })

  it('throws FORBIDDEN when trying to sanction an admin (req 18.5)', async () => {
    vi.mocked(repo.getUserDetail).mockResolvedValue({
      user: makeUser({ id: TARGET_ID, role: 'admin' }),
      sanctions: [],
      storyCount: 0,
      reportCount: 0,
    })

    await expect(
      createSanction(ADMIN_ID, TARGET_ID, {
        type: 'temporary',
        duration_hours: 24,
        reason: 'Test reason long enough',
        grace_minutes: 30,
      }),
    ).rejects.toMatchObject({ code: ERROR_CODES.FORBIDDEN.code, statusCode: 403 })
  })

  it('throws FORBIDDEN when admin tries to sanction themselves (req 18.5)', async () => {
    vi.mocked(repo.getUserDetail).mockResolvedValue({
      user: makeUser({ id: ADMIN_ID, role: 'user' }),
      sanctions: [],
      storyCount: 0,
      reportCount: 0,
    })

    await expect(
      createSanction(ADMIN_ID, ADMIN_ID, {
        type: 'temporary',
        duration_hours: 24,
        reason: 'Test reason long enough',
        grace_minutes: 30,
      }),
    ).rejects.toMatchObject({ code: ERROR_CODES.FORBIDDEN.code, statusCode: 403 })
  })

  it('throws SANCTION_EXISTS when active sanction already exists (req 18.4)', async () => {
    vi.mocked(repo.getUserDetail).mockResolvedValue({
      user: makeUser({ id: TARGET_ID, role: 'user' }),
      sanctions: [],
      storyCount: 0,
      reportCount: 0,
    })
    vi.mocked(sanctionsRepo.findActiveSanctionByUser).mockResolvedValue(makeSanction())

    await expect(
      createSanction(ADMIN_ID, TARGET_ID, {
        type: 'temporary',
        duration_hours: 24,
        reason: 'Test reason long enough',
        grace_minutes: 30,
      }),
    ).rejects.toMatchObject({ code: ERROR_CODES.SANCTION_EXISTS.code, statusCode: 409 })
  })

  it('throws INVALID_INPUT when type=temporary and duration_hours is missing (req 18.2)', async () => {
    vi.mocked(repo.getUserDetail).mockResolvedValue({
      user: makeUser({ id: TARGET_ID, role: 'user' }),
      sanctions: [],
      storyCount: 0,
      reportCount: 0,
    })
    vi.mocked(sanctionsRepo.findActiveSanctionByUser).mockResolvedValue(undefined)

    await expect(
      createSanction(ADMIN_ID, TARGET_ID, {
        type: 'temporary',
        reason: 'Test reason long enough',
        grace_minutes: 30,
        // duration_hours missing
      }),
    ).rejects.toMatchObject({ code: ERROR_CODES.INVALID_INPUT.code, statusCode: 400 })
  })

  it('throws INVALID_INPUT when duration_hours is 0 (out of range) (req 18.2)', async () => {
    vi.mocked(repo.getUserDetail).mockResolvedValue({
      user: makeUser({ id: TARGET_ID, role: 'user' }),
      sanctions: [],
      storyCount: 0,
      reportCount: 0,
    })
    vi.mocked(sanctionsRepo.findActiveSanctionByUser).mockResolvedValue(undefined)

    await expect(
      createSanction(ADMIN_ID, TARGET_ID, {
        type: 'temporary',
        duration_hours: 0,
        reason: 'Test reason long enough',
        grace_minutes: 30,
      }),
    ).rejects.toMatchObject({ code: ERROR_CODES.INVALID_INPUT.code, statusCode: 400 })
  })

  it('throws INVALID_INPUT when duration_hours exceeds 8760 (req 18.2)', async () => {
    vi.mocked(repo.getUserDetail).mockResolvedValue({
      user: makeUser({ id: TARGET_ID, role: 'user' }),
      sanctions: [],
      storyCount: 0,
      reportCount: 0,
    })
    vi.mocked(sanctionsRepo.findActiveSanctionByUser).mockResolvedValue(undefined)

    await expect(
      createSanction(ADMIN_ID, TARGET_ID, {
        type: 'temporary',
        duration_hours: 8761,
        reason: 'Test reason long enough',
        grace_minutes: 30,
      }),
    ).rejects.toMatchObject({ code: ERROR_CODES.INVALID_INPUT.code, statusCode: 400 })
  })

  it('creates temporary sanction successfully and returns it (req 18.1)', async () => {
    vi.mocked(repo.getUserDetail).mockResolvedValue({
      user: makeUser({ id: TARGET_ID, role: 'user' }),
      sanctions: [],
      storyCount: 0,
      reportCount: 0,
    })
    vi.mocked(sanctionsRepo.findActiveSanctionByUser).mockResolvedValue(undefined)

    const expectedSanction = makeSanction({ userId: TARGET_ID, adminId: ADMIN_ID })
    vi.mocked(sanctionsRepo.createSanction).mockResolvedValue(expectedSanction)

    const result = await createSanction(ADMIN_ID, TARGET_ID, {
      type: 'temporary',
      duration_hours: 24,
      reason: 'Terms violation notice',
      grace_minutes: 30,
    })

    expect(result).toBe(expectedSanction)
    expect(sanctionsRepo.createSanction).toHaveBeenCalledWith({
      userId: TARGET_ID,
      adminId: ADMIN_ID,
      type: 'temporary',
      reason: 'Terms violation notice',
      graceMins: 30,
      durationHours: 24,
    })
  })

  it('creates permanent sanction without duration_hours (req 18.3)', async () => {
    vi.mocked(repo.getUserDetail).mockResolvedValue({
      user: makeUser({ id: TARGET_ID, role: 'user' }),
      sanctions: [],
      storyCount: 0,
      reportCount: 0,
    })
    vi.mocked(sanctionsRepo.findActiveSanctionByUser).mockResolvedValue(undefined)

    const expectedSanction = makeSanction({
      userId: TARGET_ID,
      adminId: ADMIN_ID,
      type: 'permanent',
    })
    vi.mocked(sanctionsRepo.createSanction).mockResolvedValue(expectedSanction)

    const result = await createSanction(ADMIN_ID, TARGET_ID, {
      type: 'permanent',
      reason: 'Severe violation of platform rules',
      grace_minutes: 60,
    })

    expect(result.type).toBe('permanent')
    expect(sanctionsRepo.createSanction).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'permanent', durationHours: undefined }),
    )
  })

  it('sends sanction_warning notification after creating sanction (req 18.6)', async () => {
    vi.mocked(repo.getUserDetail).mockResolvedValue({
      user: makeUser({ id: TARGET_ID, role: 'user' }),
      sanctions: [],
      storyCount: 0,
      reportCount: 0,
    })
    vi.mocked(sanctionsRepo.findActiveSanctionByUser).mockResolvedValue(undefined)

    const sanction = makeSanction({ userId: TARGET_ID })
    vi.mocked(sanctionsRepo.createSanction).mockResolvedValue(sanction)

    await createSanction(ADMIN_ID, TARGET_ID, {
      type: 'temporary',
      duration_hours: 48,
      reason: 'Terms violation notice',
      grace_minutes: 30,
    })

    expect(notificationsService.createNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: TARGET_ID,
        type: 'sanction_warning',
        senderId: ADMIN_ID,
        payload: expect.objectContaining({
          reason: 'Terms violation notice',
          type: 'temporary',
        }),
      }),
    )
  })
})

// ---------------------------------------------------------------------------
// revokeSanction — req 18.10–18.11
// ---------------------------------------------------------------------------

describe('revokeSanction', () => {
  const ADMIN_ID = 'admin-user-id'
  const SANCTION_ID = 'sanction-uuid'

  beforeEach(() => { vi.clearAllMocks() })

  it('throws NOT_FOUND when sanction does not exist (req 18.10)', async () => {
    vi.mocked(sanctionsRepo.findSanctionById).mockResolvedValue(undefined)

    await expect(
      revokeSanction(ADMIN_ID, SANCTION_ID),
    ).rejects.toMatchObject({ code: ERROR_CODES.NOT_FOUND.code, statusCode: 404 })
  })

  it('calls sanctionsRepo.revokeSanction with correct id (req 18.10)', async () => {
    const sanction = makeSanction({ id: SANCTION_ID })
    vi.mocked(sanctionsRepo.findSanctionById).mockResolvedValue(sanction)
    vi.mocked(sanctionsRepo.revokeSanction).mockResolvedValue(undefined)

    await revokeSanction(ADMIN_ID, SANCTION_ID)

    expect(sanctionsRepo.revokeSanction).toHaveBeenCalledWith(SANCTION_ID)
  })

  it('sends sanction_revoked notification to the sanctioned user (req 18.11)', async () => {
    const sanction = makeSanction({ id: SANCTION_ID, userId: 'target-user-id' })
    vi.mocked(sanctionsRepo.findSanctionById).mockResolvedValue(sanction)
    vi.mocked(sanctionsRepo.revokeSanction).mockResolvedValue(undefined)

    await revokeSanction(ADMIN_ID, SANCTION_ID)

    expect(notificationsService.createNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'target-user-id',
        type: 'sanction_revoked',
        senderId: ADMIN_ID,
        payload: expect.objectContaining({ sanction_id: SANCTION_ID }),
      }),
    )
  })
})
