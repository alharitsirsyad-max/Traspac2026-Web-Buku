/**
 * Unit tests for users service — GET /me, profile update, avatar upload.
 *
 * Uses mocks for repository and R2 — no real DB or S3 required.
 *
 * Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 14.1, 14.5, 18.7
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { AppError, ERROR_CODES } from '../src/lib/errors.js'

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

vi.mock('../src/modules/users/repository.js', () => ({
  findUserById: vi.fn(),
  updateUserProfile: vi.fn(),
  updateAvatarKey: vi.fn(),
  getDashboardData: vi.fn(),
  getUnreadMessageCountPerStory: vi.fn(),
}))

vi.mock('../src/lib/r2.js', () => ({
  getPresignedPutUrl: vi.fn(),
  getPresignedGetUrl: vi.fn(),
  headObject: vi.fn(),
  getObjectRange: vi.fn(),
}))

vi.mock('../src/db/index.js', () => ({
  db: {
    query: {
      userSanctions: { findFirst: vi.fn() },
    },
  },
}))

vi.mock('../src/modules/stories/repository.js', () => ({
  findStoryByPublicId: vi.fn(),
  markMessagesRead: vi.fn(),
}))

// ---------------------------------------------------------------------------
// Imports after mocks
// ---------------------------------------------------------------------------
import {
  getMe,
  updateProfile,
  getAvatarUploadUrl,
  confirmAvatar,
  getDashboard,
} from '../src/modules/users/service.js'
import * as userRepo from '../src/modules/users/repository.js'
import * as r2 from '../src/lib/r2.js'
import { db } from '../src/db/index.js'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeUser(overrides: Partial<{
  id: string; role: string; displayName: string; email: string
}> = {}) {
  return {
    id: 'user-id-1',
    role: 'user' as const,
    email: 'user@example.com',
    displayName: 'Test User',
    passwordHash: null,
    googleId: null,
    emailVerifiedAt: new Date(),
    bio: null,
    avatarKey: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  }
}

// ---------------------------------------------------------------------------
// getMe tests — req 5.6, 18.7
// ---------------------------------------------------------------------------

describe('getMe', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns user and no pending sanction for normal user', async () => {
    const user = makeUser()
    vi.mocked(userRepo.findUserById).mockResolvedValue(user)
    vi.mocked(db.query.userSanctions.findFirst).mockResolvedValue(undefined)

    const result = await getMe(user)

    expect(result.user.id).toBe('user-id-1')
    expect(result.pending_sanction).toBeNull()
  })

  it('includes pending_sanction when user has an upcoming sanction (req 18.7)', async () => {
    const user = makeUser()
    const sanction = {
      id: 'sanction-id',
      userId: 'user-id-1',
      adminId: 'admin-id',
      type: 'temporary' as const,
      reason: 'Violation of terms',
      notifiedAt: new Date(),
      effectiveAt: new Date(Date.now() + 30 * 60 * 1000), // 30 min from now
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      revokedAt: null,
    }
    vi.mocked(userRepo.findUserById).mockResolvedValue(user)
    vi.mocked(db.query.userSanctions.findFirst).mockResolvedValue(sanction)

    const result = await getMe(user)

    expect(result.pending_sanction).toBeDefined()
    expect(result.pending_sanction?.reason).toBe('Violation of terms')
  })

  it('throws NOT_FOUND when user does not exist in DB', async () => {
    vi.mocked(userRepo.findUserById).mockResolvedValue(undefined)
    vi.mocked(db.query.userSanctions.findFirst).mockResolvedValue(undefined)

    await expect(getMe(makeUser({ id: 'ghost-id' }))).rejects.toMatchObject({
      code: ERROR_CODES.NOT_FOUND.code,
      statusCode: 404,
    })
  })
})

// ---------------------------------------------------------------------------
// updateProfile tests — req 5.1, 5.2
// ---------------------------------------------------------------------------

describe('updateProfile', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('updates profile when input is valid (req 5.1)', async () => {
    const user = makeUser()
    const updatedUser = { ...user, displayName: 'New Name', bio: 'New bio' }
    vi.mocked(userRepo.updateUserProfile).mockResolvedValue(updatedUser)

    const result = await updateProfile(user, {
      display_name: 'New Name',
      bio: 'New bio',
    })

    expect(userRepo.updateUserProfile).toHaveBeenCalledWith(
      'user-id-1',
      expect.objectContaining({ displayName: 'New Name', bio: 'New bio' }),
    )
    expect(result.displayName).toBe('New Name')
  })

  it('throws INVALID_INPUT when display_name is too short (< 2 chars) (req 5.1)', async () => {
    await expect(
      updateProfile(makeUser(), { display_name: 'A' }),
    ).rejects.toMatchObject({ code: ERROR_CODES.INVALID_INPUT.code, statusCode: 400 })
  })

  it('throws INVALID_INPUT when display_name is too long (> 50 chars) (req 5.1)', async () => {
    await expect(
      updateProfile(makeUser(), { display_name: 'A'.repeat(51) }),
    ).rejects.toMatchObject({ code: ERROR_CODES.INVALID_INPUT.code, statusCode: 400 })
  })

  it('throws INVALID_INPUT when bio exceeds 500 chars (req 5.2)', async () => {
    await expect(
      updateProfile(makeUser(), { bio: 'x'.repeat(501) }),
    ).rejects.toMatchObject({ code: ERROR_CODES.INVALID_INPUT.code, statusCode: 400 })
  })

  it('accepts bio exactly 500 chars (req 5.2 boundary)', async () => {
    const user = makeUser()
    const updatedUser = { ...user, bio: 'x'.repeat(500) }
    vi.mocked(userRepo.updateUserProfile).mockResolvedValue(updatedUser)

    const result = await updateProfile(user, { bio: 'x'.repeat(500) })
    expect(result.bio).toHaveLength(500)
  })

  it('accepts display_name exactly 2 chars (req 5.1 boundary)', async () => {
    const user = makeUser()
    const updatedUser = { ...user, displayName: 'AB' }
    vi.mocked(userRepo.updateUserProfile).mockResolvedValue(updatedUser)

    const result = await updateProfile(user, { display_name: 'AB' })
    expect(result.displayName).toBe('AB')
  })

  it('accepts display_name exactly 50 chars (req 5.1 boundary)', async () => {
    const user = makeUser()
    const name50 = 'A'.repeat(50)
    const updatedUser = { ...user, displayName: name50 }
    vi.mocked(userRepo.updateUserProfile).mockResolvedValue(updatedUser)

    const result = await updateProfile(user, { display_name: name50 })
    expect(result.displayName).toHaveLength(50)
  })
})

// ---------------------------------------------------------------------------
// getAvatarUploadUrl tests — req 5.3, 5.4
// ---------------------------------------------------------------------------

describe('getAvatarUploadUrl', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(r2.getPresignedPutUrl).mockResolvedValue('https://r2.example.com/upload?token=xyz')
  })

  it('throws INVALID_FILE_TYPE for disallowed content type (req 5.3)', async () => {
    await expect(
      getAvatarUploadUrl(makeUser(), { content_type: 'image/gif', file_size: 1024 }),
    ).rejects.toMatchObject({ code: ERROR_CODES.INVALID_FILE_TYPE.code, statusCode: 400 })
  })

  it('throws INVALID_FILE_TYPE for file size > 2 MB (req 5.4)', async () => {
    const overSize = 2 * 1024 * 1024 + 1
    await expect(
      getAvatarUploadUrl(makeUser(), { content_type: 'image/jpeg', file_size: overSize }),
    ).rejects.toMatchObject({ code: ERROR_CODES.INVALID_FILE_TYPE.code, statusCode: 400 })
  })

  it('accepts image/jpeg and returns presigned_url + key (req 5.3)', async () => {
    const result = await getAvatarUploadUrl(makeUser(), {
      content_type: 'image/jpeg',
      file_size: 100 * 1024,
    })

    expect(result.presigned_url).toBe('https://r2.example.com/upload?token=xyz')
    expect(result.key).toMatch(/^avatars\/user-id-1\/.+\.jpeg$/)
  })

  it('accepts image/png and key has .png extension (req 5.3)', async () => {
    const result = await getAvatarUploadUrl(makeUser(), {
      content_type: 'image/png',
      file_size: 50 * 1024,
    })
    expect(result.key).toMatch(/\.png$/)
  })

  it('accepts image/webp and key has .webp extension (req 5.3)', async () => {
    const result = await getAvatarUploadUrl(makeUser(), {
      content_type: 'image/webp',
      file_size: 80 * 1024,
    })
    expect(result.key).toMatch(/\.webp$/)
  })

  it('accepts file size exactly at 2 MB limit (req 5.4 boundary)', async () => {
    const exactLimit = 2 * 1024 * 1024
    const result = await getAvatarUploadUrl(makeUser(), {
      content_type: 'image/jpeg',
      file_size: exactLimit,
    })
    expect(result.presigned_url).toBeDefined()
  })

  it('R2 presigned URL is called with correct content-type', async () => {
    await getAvatarUploadUrl(makeUser(), { content_type: 'image/png', file_size: 1024 })

    expect(r2.getPresignedPutUrl).toHaveBeenCalledWith(
      expect.stringMatching(/\.png$/),
      'image/png',
      expect.any(Number),
    )
  })
})

// ---------------------------------------------------------------------------
// confirmAvatar tests — req 5.5
// ---------------------------------------------------------------------------

describe('confirmAvatar', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('throws UPLOAD_TOKEN_INVALID when key does not exist in R2 (req 5.5)', async () => {
    vi.mocked(r2.headObject).mockResolvedValue(null)

    await expect(
      confirmAvatar(makeUser(), 'avatars/user-id-1/nonexistent.jpeg'),
    ).rejects.toMatchObject({ code: ERROR_CODES.UPLOAD_TOKEN_INVALID.code })
  })

  it('updates avatar_key when key exists in R2 (req 5.5)', async () => {
    const user = makeUser()
    vi.mocked(r2.headObject).mockResolvedValue({ size: 102400 })
    vi.mocked(userRepo.updateAvatarKey).mockResolvedValue(undefined)
    vi.mocked(userRepo.findUserById).mockResolvedValue({
      ...user,
      avatarKey: 'avatars/user-id-1/new.jpeg',
    })

    const result = await confirmAvatar(user, 'avatars/user-id-1/new.jpeg')

    expect(userRepo.updateAvatarKey).toHaveBeenCalledWith('user-id-1', 'avatars/user-id-1/new.jpeg')
    expect(result.avatarKey).toBe('avatars/user-id-1/new.jpeg')
  })
})

// ---------------------------------------------------------------------------
// getDashboard tests — req 14.1, 14.5
// ---------------------------------------------------------------------------

describe('getDashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('throws FORBIDDEN when caller is admin (req 14.5)', async () => {
    await expect(
      getDashboard(makeUser({ role: 'admin' })),
    ).rejects.toMatchObject({ code: ERROR_CODES.FORBIDDEN.code, statusCode: 403 })
  })

  it('returns stories list for a regular user (req 14.1)', async () => {
    const storyRows = [
      {
        id: 'story-id-1',
        publicId: 'abc1234567',
        title: 'My Story',
        isAnonymous: false,
        status: 'active' as const,
        createdAt: new Date(),
        viewCount: 42,
        ratingSum: 18,
        ratingCount: 4,
        messageCount: 5,
        avgRating: 4.5,
        unreadMessageCount: 2,
      },
    ]
    vi.mocked(userRepo.getDashboardData).mockResolvedValue(storyRows)

    const result = await getDashboard(makeUser())

    expect(result.stories).toHaveLength(1)
    expect(result.stories[0]?.title).toBe('My Story')
    expect(result.stories[0]?.viewCount).toBe(42)
    expect(result.stories[0]?.unreadMessageCount).toBe(2)
  })

  it('returns empty array when user has no stories', async () => {
    vi.mocked(userRepo.getDashboardData).mockResolvedValue([])

    const result = await getDashboard(makeUser())

    expect(result.stories).toHaveLength(0)
  })

  it('avg_rating is null when ratingCount = 0', async () => {
    const storyRows = [
      {
        id: 'story-id-1',
        publicId: 'abc1234567',
        title: 'Unrated Story',
        isAnonymous: false,
        status: 'active' as const,
        createdAt: new Date(),
        viewCount: 0,
        ratingSum: 0,
        ratingCount: 0,
        messageCount: 0,
        avgRating: null,
        unreadMessageCount: 0,
      },
    ]
    vi.mocked(userRepo.getDashboardData).mockResolvedValue(storyRows)

    const result = await getDashboard(makeUser())

    expect(result.stories[0]?.avgRating).toBeNull()
  })
})
