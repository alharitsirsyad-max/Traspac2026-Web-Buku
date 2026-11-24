/**
 * Notifications service unit tests.
 *
 * Tests business logic in isolation using stub repositories.
 * Requirements: 19.8–19.12
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'

// ---------------------------------------------------------------------------
// Stub the repository so tests don't hit the DB
// ---------------------------------------------------------------------------
const mockCreateNotification = vi.fn().mockResolvedValue(undefined)
const mockCreateManyNotifications = vi.fn().mockResolvedValue(undefined)
const mockListNotifications = vi.fn()
const mockGetUnreadCount = vi.fn()
const mockMarkOneRead = vi.fn().mockResolvedValue(undefined)
const mockMarkAllRead = vi.fn().mockResolvedValue(undefined)
const mockFindAdminUserIds = vi.fn()
const mockFindNotificationById = vi.fn()

vi.mock('../src/modules/notifications/repository.js', () => ({
  createNotification: mockCreateNotification,
  createManyNotifications: mockCreateManyNotifications,
  listNotifications: mockListNotifications,
  getUnreadCount: mockGetUnreadCount,
  markOneRead: mockMarkOneRead,
  markAllRead: mockMarkAllRead,
  findAdminUserIds: mockFindAdminUserIds,
  findNotificationById: mockFindNotificationById,
}))

// Import AFTER mocking
const {
  createNotification,
  createNotificationsForAllAdmins,
  listNotifications,
  getUnreadCount,
  markRead,
  markAllRead,
} = await import('../src/modules/notifications/service.js')

const { AppError, ERROR_CODES } = await import('../src/lib/errors.js')

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const USER_A = '00000000-0000-0000-0000-000000000001'
const USER_B = '00000000-0000-0000-0000-000000000002'
const NOTIF_ID = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'

beforeEach(() => {
  vi.clearAllMocks()
})

// ---------------------------------------------------------------------------
// createNotification
// ---------------------------------------------------------------------------
describe('createNotification', () => {
  it('creates notification when senderId is undefined (req 19.8)', async () => {
    await createNotification({ userId: USER_A, type: 'test', payload: {} })

    expect(mockCreateNotification).toHaveBeenCalledOnce()
  })

  it('creates notification when senderId differs from userId (req 19.8)', async () => {
    await createNotification({
      userId: USER_A,
      type: 'test',
      payload: {},
      senderId: USER_B,
    })

    expect(mockCreateNotification).toHaveBeenCalledOnce()
    expect(mockCreateNotification).toHaveBeenCalledWith({
      userId: USER_A,
      type: 'test',
      payload: {},
    })
  })

  it('skips self-notification when senderId === userId (req 19.8)', async () => {
    await createNotification({
      userId: USER_A,
      type: 'test',
      payload: {},
      senderId: USER_A,
    })

    expect(mockCreateNotification).not.toHaveBeenCalled()
  })

  it('passes correct payload to repository', async () => {
    const payload = { storyId: 'story-123', title: 'My Story' }

    await createNotification({ userId: USER_A, type: 'new_review', payload })

    expect(mockCreateNotification).toHaveBeenCalledWith({
      userId: USER_A,
      type: 'new_review',
      payload,
    })
  })
})

// ---------------------------------------------------------------------------
// createNotificationsForAllAdmins
// ---------------------------------------------------------------------------
describe('createNotificationsForAllAdmins', () => {
  it('calls createManyNotifications for all admin ids when no senderId', async () => {
    mockFindAdminUserIds.mockResolvedValue([USER_A, USER_B])

    await createNotificationsForAllAdmins({ type: 'report', payload: {} })

    expect(mockCreateManyNotifications).toHaveBeenCalledOnce()
    expect(mockCreateManyNotifications).toHaveBeenCalledWith([
      { userId: USER_A, type: 'report', payload: {} },
      { userId: USER_B, type: 'report', payload: {} },
    ])
  })

  it('filters out senderId from admin notifications', async () => {
    mockFindAdminUserIds.mockResolvedValue([USER_A, USER_B])

    await createNotificationsForAllAdmins({
      type: 'report',
      payload: {},
      senderId: USER_A,
    })

    expect(mockCreateManyNotifications).toHaveBeenCalledWith([
      { userId: USER_B, type: 'report', payload: {} },
    ])
  })

  it('does not call createManyNotifications when all admins are filtered out', async () => {
    mockFindAdminUserIds.mockResolvedValue([USER_A])

    await createNotificationsForAllAdmins({
      type: 'report',
      payload: {},
      senderId: USER_A,
    })

    expect(mockCreateManyNotifications).not.toHaveBeenCalled()
  })

  it('does not call createManyNotifications when no admins exist', async () => {
    mockFindAdminUserIds.mockResolvedValue([])

    await createNotificationsForAllAdmins({ type: 'report', payload: {} })

    expect(mockCreateManyNotifications).not.toHaveBeenCalled()
  })
})

// ---------------------------------------------------------------------------
// listNotifications
// ---------------------------------------------------------------------------
describe('listNotifications', () => {
  it('delegates to repository and returns result (req 19.9)', async () => {
    const expected = { notifications: [], nextCursor: null }
    mockListNotifications.mockResolvedValue(expected)

    const result = await listNotifications(USER_A)

    expect(mockListNotifications).toHaveBeenCalledWith(USER_A, undefined, undefined)
    expect(result).toEqual(expected)
  })

  it('passes cursor and limit to repository', async () => {
    mockListNotifications.mockResolvedValue({ notifications: [], nextCursor: null })

    await listNotifications(USER_A, 'cursor123', 10)

    expect(mockListNotifications).toHaveBeenCalledWith(USER_A, 'cursor123', 10)
  })
})

// ---------------------------------------------------------------------------
// getUnreadCount
// ---------------------------------------------------------------------------
describe('getUnreadCount', () => {
  it('returns count from repository (req 19.10)', async () => {
    mockGetUnreadCount.mockResolvedValue(5)

    const result = await getUnreadCount(USER_A)

    expect(result).toBe(5)
    expect(mockGetUnreadCount).toHaveBeenCalledWith(USER_A)
  })

  it('returns 0 when there are no unread notifications', async () => {
    mockGetUnreadCount.mockResolvedValue(0)

    const result = await getUnreadCount(USER_A)

    expect(result).toBe(0)
  })
})

// ---------------------------------------------------------------------------
// markRead
// ---------------------------------------------------------------------------
describe('markRead', () => {
  it('calls markOneRead when notification belongs to user (req 19.11)', async () => {
    mockFindNotificationById.mockResolvedValue({ id: NOTIF_ID, userId: USER_A })

    await markRead(USER_A, NOTIF_ID)

    expect(mockMarkOneRead).toHaveBeenCalledWith(USER_A, NOTIF_ID)
  })

  it('throws NOT_FOUND when notification does not exist (req 19.11)', async () => {
    mockFindNotificationById.mockResolvedValue(undefined)

    await expect(markRead(USER_A, NOTIF_ID)).rejects.toThrow(AppError)
    await expect(markRead(USER_A, NOTIF_ID)).rejects.toMatchObject({
      code: ERROR_CODES.NOT_FOUND.code,
    })
    expect(mockMarkOneRead).not.toHaveBeenCalled()
  })

  it('throws NOT_FOUND when notification belongs to different user (req 19.11)', async () => {
    mockFindNotificationById.mockResolvedValue({ id: NOTIF_ID, userId: USER_B })

    await expect(markRead(USER_A, NOTIF_ID)).rejects.toThrow(AppError)
    await expect(markRead(USER_A, NOTIF_ID)).rejects.toMatchObject({
      code: ERROR_CODES.NOT_FOUND.code,
    })
    expect(mockMarkOneRead).not.toHaveBeenCalled()
  })
})

// ---------------------------------------------------------------------------
// markAllRead
// ---------------------------------------------------------------------------
describe('markAllRead', () => {
  it('delegates to repository (req 19.12)', async () => {
    await markAllRead(USER_A)

    expect(mockMarkAllRead).toHaveBeenCalledOnce()
    expect(mockMarkAllRead).toHaveBeenCalledWith(USER_A)
  })
})
