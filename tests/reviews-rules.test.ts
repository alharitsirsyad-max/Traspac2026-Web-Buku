/**
 * Unit tests for reviews and messages service business rules.
 *
 * Uses mocks for the repository and DB — no real database required.
 *
 * Requirements: 10.1–10.6, 11.1–11.5, 12.1–12.9
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { AppError, ERROR_CODES } from '../src/lib/errors.js'

// ---------------------------------------------------------------------------
// Mock repository and DB
// ---------------------------------------------------------------------------

vi.mock('../src/modules/reviews/repository.js', () => ({
  findReviewByUserAndStory: vi.fn(),
  findReviewByUserAndStoryForAnon: vi.fn(),
  getMaxAnonNumber: vi.fn(),
  createMessage: vi.fn(),
  findMessageById: vi.fn(),
  findMessagesByStory: vi.fn(),
  findStoryByPublicId: vi.fn(),
}))

vi.mock('../src/db/index.js', () => ({
  db: {
    transaction: vi.fn(),
    insert: vi.fn(),
    update: vi.fn(),
    query: {
      reviews: { findFirst: vi.fn() },
      messages: { findFirst: vi.fn() },
    },
  },
}))

vi.mock('../src/lib/anon-serializer.js', () => ({
  serializeMessage: vi.fn((msg, _authorId, _role) => ({ ...msg, is_author_reply: false })),
}))

// Mock notifications service so createReview/createMessage don't hit the DB for notifications
vi.mock('../src/modules/notifications/service.js', () => ({
  createNotification: vi.fn().mockResolvedValue(undefined),
  createNotificationsForAllAdmins: vi.fn().mockResolvedValue(undefined),
}))

// ---------------------------------------------------------------------------
// Imports after mocks
// ---------------------------------------------------------------------------
import {
  createReview,
  getMyIdentity,
  createMessage,
} from '../src/modules/reviews/service.js'
import * as repo from '../src/modules/reviews/repository.js'
import { db } from '../src/db/index.js'
import * as notificationsService from '../src/modules/notifications/service.js'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeUser(overrides: Partial<{ id: string; role: string }> = {}) {
  return {
    id: 'user-reader-id',
    role: 'user',
    email: 'reader@example.com',
    displayName: 'Reader',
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

function makeStory(overrides: Partial<{
  id: string; publicId: string; authorId: string; isAnonymous: boolean; status: string
}> = {}) {
  return {
    id: 'story-uuid',
    publicId: 'abc1234567',
    authorId: 'author-id',
    title: 'Test Story',
    isAnonymous: false,
    ageRatingId: 1,
    pdfKey: 'stories/test.pdf',
    pdfSize: 1024,
    status: 'active',
    createdAt: new Date(),
    ...overrides,
  }
}

function makeReview(overrides: Partial<{
  id: string; userId: string; storyId: string; isAnonymous: boolean; anonNumber: number | null
}> = {}) {
  return {
    id: 'review-id',
    userId: 'user-reader-id',
    storyId: 'story-uuid',
    rating: 4,
    isAnonymous: false,
    anonNumber: null,
    createdAt: new Date(),
    ...overrides,
  }
}

// ---------------------------------------------------------------------------
// getMyIdentity tests — req 11.4, 11.5
// ---------------------------------------------------------------------------

describe('getMyIdentity', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns has_review=false and null fields when no review exists', async () => {
    vi.mocked(repo.findStoryByPublicId).mockResolvedValue(makeStory())
    vi.mocked(repo.findReviewByUserAndStory).mockResolvedValue(undefined)

    const result = await getMyIdentity(makeUser(), 'abc1234567')

    expect(result.has_review).toBe(false)
    expect(result.is_anonymous).toBeNull()
    expect(result.anon_number).toBeNull()
  })

  it('returns has_review=true with is_anonymous=false when review is not anonymous', async () => {
    vi.mocked(repo.findStoryByPublicId).mockResolvedValue(makeStory())
    vi.mocked(repo.findReviewByUserAndStory).mockResolvedValue(
      makeReview({ isAnonymous: false, anonNumber: null }),
    )

    const result = await getMyIdentity(makeUser(), 'abc1234567')

    expect(result.has_review).toBe(true)
    expect(result.is_anonymous).toBe(false)
    expect(result.anon_number).toBeNull()
  })

  it('returns has_review=true with is_anonymous=true and anon_number when review is anonymous', async () => {
    vi.mocked(repo.findStoryByPublicId).mockResolvedValue(makeStory())
    vi.mocked(repo.findReviewByUserAndStory).mockResolvedValue(
      makeReview({ isAnonymous: true, anonNumber: 1 }),
    )

    const result = await getMyIdentity(makeUser(), 'abc1234567')

    expect(result.has_review).toBe(true)
    expect(result.is_anonymous).toBe(true)
    expect(result.anon_number).toBe(1)
  })

  it('throws NOT_FOUND when story does not exist', async () => {
    vi.mocked(repo.findStoryByPublicId).mockResolvedValue(undefined)

    await expect(getMyIdentity(makeUser(), 'nonexistent')).rejects.toMatchObject({
      code: ERROR_CODES.NOT_FOUND.code,
      statusCode: 404,
    })
  })
})

// ---------------------------------------------------------------------------
// createReview tests — req 10.1–10.6, 11.1
// ---------------------------------------------------------------------------

describe('createReview', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('throws NOT_FOUND when story does not exist', async () => {
    vi.mocked(repo.findStoryByPublicId).mockResolvedValue(undefined)

    await expect(
      createReview(makeUser(), 'no-story', { rating: 5, is_anonymous: false }),
    ).rejects.toMatchObject({ code: ERROR_CODES.NOT_FOUND.code })
  })

  it('throws SELF_REVIEW when caller is the story author (req 10.2)', async () => {
    vi.mocked(repo.findStoryByPublicId).mockResolvedValue(
      makeStory({ authorId: 'author-id' }),
    )

    await expect(
      createReview(makeUser({ id: 'author-id' }), 'abc1234567', {
        rating: 4,
        is_anonymous: false,
      }),
    ).rejects.toMatchObject({ code: ERROR_CODES.SELF_REVIEW.code, statusCode: 403 })
  })

  it('throws ALREADY_REVIEWED when user already has a review (req 10.3)', async () => {
    vi.mocked(repo.findStoryByPublicId).mockResolvedValue(makeStory())
    vi.mocked(repo.findReviewByUserAndStory).mockResolvedValue(makeReview())

    await expect(
      createReview(makeUser(), 'abc1234567', { rating: 3, is_anonymous: false }),
    ).rejects.toMatchObject({ code: ERROR_CODES.ALREADY_REVIEWED.code, statusCode: 409 })
  })

  it('non-anonymous review succeeds: anon_number = null (req 10.5)', async () => {
    vi.mocked(repo.findStoryByPublicId).mockResolvedValue(makeStory())
    vi.mocked(repo.findReviewByUserAndStory).mockResolvedValue(undefined)

    const expectedReview = makeReview({ isAnonymous: false, anonNumber: null })
    vi.mocked(db.transaction).mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) => {
      const mockTx = {
        insert: vi.fn().mockReturnValue({
          values: vi.fn().mockReturnValue({
            returning: vi.fn().mockResolvedValue([expectedReview]),
          }),
        }),
        update: vi.fn().mockReturnValue({
          set: vi.fn().mockReturnValue({
            where: vi.fn().mockResolvedValue(undefined),
          }),
        }),
      }
      return fn(mockTx)
    })

    const result = await createReview(makeUser(), 'abc1234567', {
      rating: 4,
      is_anonymous: false,
    })

    expect(result.isAnonymous).toBe(false)
    expect(result.anonNumber).toBeNull()
  })

  it('anonymous review succeeds: anon_number assigned (req 10.4)', async () => {
    vi.mocked(repo.findStoryByPublicId).mockResolvedValue(makeStory())
    vi.mocked(repo.findReviewByUserAndStory).mockResolvedValue(undefined)
    vi.mocked(repo.getMaxAnonNumber).mockResolvedValue(0) // first anonymous reviewer

    const expectedReview = makeReview({ isAnonymous: true, anonNumber: 1 })
    vi.mocked(db.transaction).mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) => {
      const mockTx = {
        insert: vi.fn().mockReturnValue({
          values: vi.fn().mockReturnValue({
            returning: vi.fn().mockResolvedValue([expectedReview]),
          }),
        }),
        update: vi.fn().mockReturnValue({
          set: vi.fn().mockReturnValue({
            where: vi.fn().mockResolvedValue(undefined),
          }),
        }),
      }
      // Expose the tx for getMaxAnonNumber mock
      vi.mocked(repo.getMaxAnonNumber).mockResolvedValue(0)
      return fn(mockTx)
    })

    const result = await createReview(makeUser(), 'abc1234567', {
      rating: 5,
      is_anonymous: true,
    })

    expect(result.isAnonymous).toBe(true)
    expect(result.anonNumber).toBe(1)
  })
})

// ---------------------------------------------------------------------------
// createMessage tests — req 11.2, 11.3, 12.1–12.5
// ---------------------------------------------------------------------------

describe('createMessage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('throws NOT_FOUND when story does not exist', async () => {
    vi.mocked(repo.findStoryByPublicId).mockResolvedValue(undefined)

    await expect(
      createMessage(makeUser(), 'no-story', { body: 'Hello' }),
    ).rejects.toMatchObject({ code: ERROR_CODES.NOT_FOUND.code })
  })

  it('non-author without review throws REVIEW_REQUIRED (req 12.1)', async () => {
    vi.mocked(repo.findStoryByPublicId).mockResolvedValue(makeStory())
    vi.mocked(repo.findReviewByUserAndStory).mockResolvedValue(undefined)

    await expect(
      createMessage(makeUser({ id: 'non-author' }), 'abc1234567', { body: 'Hi' }),
    ).rejects.toMatchObject({ code: ERROR_CODES.REVIEW_REQUIRED.code, statusCode: 403 })
  })

  it('non-author with review succeeds and uses review is_anonymous (req 11.2)', async () => {
    vi.mocked(repo.findStoryByPublicId).mockResolvedValue(makeStory())
    vi.mocked(repo.findReviewByUserAndStory).mockResolvedValue(
      makeReview({ isAnonymous: true }),
    )

    const expectedMsg = {
      id: 'msg-id',
      storyId: 'story-uuid',
      userId: 'user-reader-id',
      parentId: null,
      body: 'Hi',
      isAnonymous: true,  // taken from review, not from input
      status: 'active',
      readByAuthorAt: null,
      createdAt: new Date(),
    }
    vi.mocked(repo.createMessage).mockResolvedValue(expectedMsg)

    const result = await createMessage(makeUser(), 'abc1234567', { body: 'Hi' })

    expect(repo.createMessage).toHaveBeenCalledWith(
      expect.objectContaining({ isAnonymous: true }),
    )
    expect(result.isAnonymous).toBe(true)
  })

  it('is_anonymous in message ignores client input — locked to review (req 11.2)', async () => {
    // Review says is_anonymous=false — client tries to force true via body input
    vi.mocked(repo.findStoryByPublicId).mockResolvedValue(makeStory())
    vi.mocked(repo.findReviewByUserAndStory).mockResolvedValue(
      makeReview({ isAnonymous: false }),
    )

    const expectedMsg = {
      id: 'msg-id',
      storyId: 'story-uuid',
      userId: 'user-reader-id',
      parentId: null,
      body: 'Hi',
      isAnonymous: false,
      status: 'active',
      readByAuthorAt: null,
      createdAt: new Date(),
    }
    vi.mocked(repo.createMessage).mockResolvedValue(expectedMsg)

    await createMessage(makeUser(), 'abc1234567', { body: 'Hi' })

    // Must be called with is_anonymous=false regardless of any input
    expect(repo.createMessage).toHaveBeenCalledWith(
      expect.objectContaining({ isAnonymous: false }),
    )
  })

  it('author without parent_id throws FORBIDDEN (req 12.3)', async () => {
    vi.mocked(repo.findStoryByPublicId).mockResolvedValue(
      makeStory({ authorId: 'author-id' }),
    )

    await expect(
      createMessage(makeUser({ id: 'author-id' }), 'abc1234567', { body: 'Hi' }),
    ).rejects.toMatchObject({ code: ERROR_CODES.FORBIDDEN.code, statusCode: 403 })
  })

  it('author replying to their own message throws FORBIDDEN (req 12.5)', async () => {
    vi.mocked(repo.findStoryByPublicId).mockResolvedValue(
      makeStory({ authorId: 'author-id' }),
    )

    const parentMessage = {
      id: 'parent-msg-id',
      storyId: 'story-uuid',
      userId: 'author-id',  // same as caller — can't reply to own message
      parentId: null,
      body: 'My message',
      isAnonymous: false,
      status: 'active',
      readByAuthorAt: null,
      createdAt: new Date(),
    }
    vi.mocked(repo.findMessageById).mockResolvedValue(parentMessage)

    await expect(
      createMessage(makeUser({ id: 'author-id' }), 'abc1234567', {
        body: 'Reply',
        parent_id: 'parent-msg-id',
      }),
    ).rejects.toMatchObject({ code: ERROR_CODES.FORBIDDEN.code, statusCode: 403 })
  })

  it('author replying to someone else with valid parent_id succeeds (req 12.4)', async () => {
    vi.mocked(repo.findStoryByPublicId).mockResolvedValue(
      makeStory({ authorId: 'author-id', isAnonymous: false }),
    )

    const parentMessage = {
      id: 'parent-msg-id',
      storyId: 'story-uuid',
      userId: 'reviewer-id',  // different from author
      parentId: null,
      body: 'Reviewer message',
      isAnonymous: false,
      status: 'active',
      readByAuthorAt: null,
      createdAt: new Date(),
    }
    vi.mocked(repo.findMessageById).mockResolvedValue(parentMessage)

    const expectedMsg = {
      id: 'reply-id',
      storyId: 'story-uuid',
      userId: 'author-id',
      parentId: 'parent-msg-id',
      body: 'Author reply',
      isAnonymous: false,
      status: 'active',
      readByAuthorAt: null,
      createdAt: new Date(),
    }
    vi.mocked(repo.createMessage).mockResolvedValue(expectedMsg)

    const result = await createMessage(
      makeUser({ id: 'author-id' }),
      'abc1234567',
      { body: 'Author reply', parent_id: 'parent-msg-id' },
    )

    expect(result.userId).toBe('author-id')
    expect(repo.createMessage).toHaveBeenCalledWith(
      expect.objectContaining({ parentId: 'parent-msg-id' }),
    )
  })

  it('author message is_anonymous is locked to story.is_anonymous (req 11.3)', async () => {
    vi.mocked(repo.findStoryByPublicId).mockResolvedValue(
      makeStory({ authorId: 'author-id', isAnonymous: true }),
    )

    const parentMessage = {
      id: 'parent-msg-id',
      storyId: 'story-uuid',
      userId: 'reviewer-id',
      parentId: null,
      body: 'From reviewer',
      isAnonymous: true,
      status: 'active',
      readByAuthorAt: null,
      createdAt: new Date(),
    }
    vi.mocked(repo.findMessageById).mockResolvedValue(parentMessage)

    const expectedMsg = {
      id: 'reply-id',
      storyId: 'story-uuid',
      userId: 'author-id',
      parentId: 'parent-msg-id',
      body: 'Author reply',
      isAnonymous: true,  // must match story.isAnonymous
      status: 'active',
      readByAuthorAt: null,
      createdAt: new Date(),
    }
    vi.mocked(repo.createMessage).mockResolvedValue(expectedMsg)

    await createMessage(
      makeUser({ id: 'author-id' }),
      'abc1234567',
      { body: 'Author reply', parent_id: 'parent-msg-id' },
    )

    // Author's is_anonymous must equal story.is_anonymous = true
    expect(repo.createMessage).toHaveBeenCalledWith(
      expect.objectContaining({ isAnonymous: true }),
    )
  })
})

// ---------------------------------------------------------------------------
// Notification integration tests — req 10.7, 12.6, 12.7, 19.1–19.3, 19.8
// ---------------------------------------------------------------------------

describe('createReview — notifications (req 10.7, 19.1, 19.8)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  function setupSuccessfulTransaction(review: ReturnType<typeof makeReview>) {
    vi.mocked(db.transaction).mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) => {
      const mockTx = {
        insert: vi.fn().mockReturnValue({
          values: vi.fn().mockReturnValue({
            returning: vi.fn().mockResolvedValue([review]),
          }),
        }),
        update: vi.fn().mockReturnValue({
          set: vi.fn().mockReturnValue({
            where: vi.fn().mockResolvedValue(undefined),
          }),
        }),
      }
      vi.mocked(repo.getMaxAnonNumber).mockResolvedValue(0)
      return fn(mockTx)
    })
  }

  it('notifies story author with story_rated after non-anonymous review (req 10.7, 19.1)', async () => {
    const story = makeStory({ authorId: 'author-id' })
    vi.mocked(repo.findStoryByPublicId).mockResolvedValue(story)
    vi.mocked(repo.findReviewByUserAndStory).mockResolvedValue(undefined)

    const review = makeReview({ isAnonymous: false, anonNumber: null })
    setupSuccessfulTransaction(review)

    await createReview(makeUser({ id: 'user-reader-id' }), 'abc1234567', { rating: 4, is_anonymous: false })

    expect(notificationsService.createNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'author-id',
        type: 'story_rated',
        senderId: 'user-reader-id',
        payload: expect.objectContaining({
          rating: 4,
          reviewer_label: 'Reader',
        }),
      }),
    )
  })

  it('uses anonymized label for anonymous review in notification (req 19.1, 13.6)', async () => {
    const story = makeStory({ authorId: 'author-id' })
    vi.mocked(repo.findStoryByPublicId).mockResolvedValue(story)
    vi.mocked(repo.findReviewByUserAndStory).mockResolvedValue(undefined)

    const review = makeReview({ isAnonymous: true, anonNumber: 3 })
    setupSuccessfulTransaction(review)

    await createReview(makeUser(), 'abc1234567', { rating: 5, is_anonymous: true })

    expect(notificationsService.createNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        payload: expect.objectContaining({
          reviewer_label: 'Anonim #3',
        }),
      }),
    )
  })

  it('passes senderId to createNotification for self-notification guard (req 19.8)', async () => {
    const story = makeStory({ authorId: 'author-id' })
    vi.mocked(repo.findStoryByPublicId).mockResolvedValue(story)
    vi.mocked(repo.findReviewByUserAndStory).mockResolvedValue(undefined)

    const review = makeReview({ isAnonymous: false, anonNumber: null })
    setupSuccessfulTransaction(review)

    await createReview(makeUser({ id: 'user-reader-id' }), 'abc1234567', {
      rating: 4,
      is_anonymous: false,
    })

    expect(notificationsService.createNotification).toHaveBeenCalledWith(
      expect.objectContaining({ senderId: 'user-reader-id' }),
    )
  })
})

describe('createMessage — notifications (req 12.6, 12.7, 19.2, 19.3, 19.8)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('notifies story author with message_received after non-author message (req 12.6, 19.2)', async () => {
    const story = makeStory({ authorId: 'author-id' })
    vi.mocked(repo.findStoryByPublicId).mockResolvedValue(story)
    vi.mocked(repo.findReviewByUserAndStory).mockResolvedValue(
      makeReview({ isAnonymous: false, anonNumber: null }),
    )

    const msg = {
      id: 'msg-1',
      storyId: 'story-uuid',
      userId: 'user-reader-id',
      parentId: null,
      body: 'Hi',
      isAnonymous: false,
      status: 'active',
      readByAuthorAt: null,
      createdAt: new Date(),
    }
    vi.mocked(repo.createMessage).mockResolvedValue(msg)

    await createMessage(makeUser(), 'abc1234567', { body: 'Hi' })

    expect(notificationsService.createNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'author-id',
        type: 'message_received',
        senderId: 'user-reader-id',
        payload: expect.objectContaining({
          message_id: 'msg-1',
          sender_label: 'Reader',
        }),
      }),
    )
  })

  it('uses anonymized sender_label for anonymous reviewer message (req 19.2, 13.6)', async () => {
    const story = makeStory({ authorId: 'author-id' })
    vi.mocked(repo.findStoryByPublicId).mockResolvedValue(story)
    vi.mocked(repo.findReviewByUserAndStory).mockResolvedValue(
      makeReview({ isAnonymous: true, anonNumber: 2 }),
    )

    const msg = {
      id: 'msg-2',
      storyId: 'story-uuid',
      userId: 'user-reader-id',
      parentId: null,
      body: 'Anon message',
      isAnonymous: true,
      status: 'active',
      readByAuthorAt: null,
      createdAt: new Date(),
    }
    vi.mocked(repo.createMessage).mockResolvedValue(msg)

    await createMessage(makeUser(), 'abc1234567', { body: 'Anon message' })

    expect(notificationsService.createNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'message_received',
        payload: expect.objectContaining({ sender_label: 'Anonim #2' }),
      }),
    )
  })

  it('notifies parent message owner with message_reply when replying (req 12.7, 19.3)', async () => {
    const story = makeStory({ authorId: 'author-id' })
    vi.mocked(repo.findStoryByPublicId).mockResolvedValue(story)
    vi.mocked(repo.findReviewByUserAndStory).mockResolvedValue(makeReview())

    const parentMessage = {
      id: 'parent-id',
      storyId: 'story-uuid',
      userId: 'parent-owner-id',
      parentId: null,
      body: 'Parent',
      isAnonymous: false,
      status: 'active',
      readByAuthorAt: null,
      createdAt: new Date(),
    }
    vi.mocked(repo.findMessageById).mockResolvedValue(parentMessage)

    const reply = {
      id: 'reply-id',
      storyId: 'story-uuid',
      userId: 'user-reader-id',
      parentId: 'parent-id',
      body: 'Reply',
      isAnonymous: false,
      status: 'active',
      readByAuthorAt: null,
      createdAt: new Date(),
    }
    vi.mocked(repo.createMessage).mockResolvedValue(reply)

    await createMessage(makeUser(), 'abc1234567', { body: 'Reply', parent_id: 'parent-id' })

    // Should notify parent owner with message_reply
    expect(notificationsService.createNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'parent-owner-id',
        type: 'message_reply',
        senderId: 'user-reader-id',
        payload: expect.objectContaining({
          message_id: 'reply-id',
        }),
      }),
    )
  })

  it('sends two notifications when replying: message_received + message_reply (req 12.6, 12.7)', async () => {
    const story = makeStory({ authorId: 'author-id' })
    vi.mocked(repo.findStoryByPublicId).mockResolvedValue(story)
    vi.mocked(repo.findReviewByUserAndStory).mockResolvedValue(makeReview())

    const parentMessage = {
      id: 'parent-id',
      storyId: 'story-uuid',
      userId: 'parent-owner-id',
      parentId: null,
      body: 'Parent',
      isAnonymous: false,
      status: 'active',
      readByAuthorAt: null,
      createdAt: new Date(),
    }
    vi.mocked(repo.findMessageById).mockResolvedValue(parentMessage)

    const reply = {
      id: 'reply-id',
      storyId: 'story-uuid',
      userId: 'user-reader-id',
      parentId: 'parent-id',
      body: 'Reply',
      isAnonymous: false,
      status: 'active',
      readByAuthorAt: null,
      createdAt: new Date(),
    }
    vi.mocked(repo.createMessage).mockResolvedValue(reply)

    await createMessage(makeUser(), 'abc1234567', { body: 'Reply', parent_id: 'parent-id' })

    const calls = vi.mocked(notificationsService.createNotification).mock.calls
    const types = calls.map((c) => c[0].type)
    expect(types).toContain('message_received')
    expect(types).toContain('message_reply')
  })
})
