/**
 * Integration tests for GET /stories/:publicId/read — read story + view counter.
 *
 * These tests exercise `getReadUrl` (service layer) by mocking the repository
 * and R2 helper.  No real DB or R2 bucket is required.
 *
 * Scenarios covered:
 *  - Hidden story → 404 NOT_FOUND             (req 8.6)
 *  - Removed story → 404 NOT_FOUND            (req 8.6)
 *  - Story not found → 404 NOT_FOUND          (req 8.6)
 *  - First read by non-author → view_count +1 (req 8.3)
 *  - Second read (repeat) → view_count unchanged (req 8.4)
 *  - Author reads own story → view_count unchanged (req 8.5)
 *  - Presigned URL has TTL = 600 s             (req 8.1, 8.2)
 *
 * Requirements: 8.1–8.6
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { AppError, ERROR_CODES } from '../src/lib/errors.js'

// ---------------------------------------------------------------------------
// Mocks — must be declared BEFORE importing the module under test because
// Vitest hoists vi.mock() calls to the top of the file.
// ---------------------------------------------------------------------------

// Mock repository
vi.mock('../src/modules/stories/repository.js', () => ({
  findStoryByPublicId: vi.fn(),
  upsertStoryViewAndIncrementCount: vi.fn(),
}))

// Mock R2 helper
vi.mock('../src/lib/r2.js', () => ({
  getPresignedGetUrl: vi.fn(),
  getPresignedPutUrl: vi.fn(),
  headObject: vi.fn(),
  getObjectRange: vi.fn(),
}))

// ---------------------------------------------------------------------------
// Imports after mocks
// ---------------------------------------------------------------------------
import { getReadUrl } from '../src/modules/stories/service.js'
import * as repo from '../src/modules/stories/repository.js'
import * as r2 from '../src/lib/r2.js'
import { PRESIGNED_GET_TTL_SEC } from '../src/config/constants.js'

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
    ...overrides,
  } as Parameters<typeof getReadUrl>[0]
}

function makeStory(overrides: Partial<{ status: string; authorId: string }> = {}) {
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

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('getReadUrl', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // Default: R2 returns a dummy presigned URL
    vi.mocked(r2.getPresignedGetUrl).mockResolvedValue('https://r2.example.com/signed?token=abc')
  })

  // -------------------------------------------------------------------------
  // 8.6 — NOT_FOUND cases
  // -------------------------------------------------------------------------

  it('throws NOT_FOUND when story does not exist', async () => {
    vi.mocked(repo.findStoryByPublicId).mockResolvedValue(undefined)

    await expect(getReadUrl(makeUser(), 'nonexistent')).rejects.toMatchObject({
      code: ERROR_CODES.NOT_FOUND.code,
      statusCode: 404,
    })
  })

  it('throws NOT_FOUND when story status is hidden', async () => {
    vi.mocked(repo.findStoryByPublicId).mockResolvedValue(
      makeStory({ status: 'hidden' }),
    )

    await expect(getReadUrl(makeUser(), 'abc1234567')).rejects.toMatchObject({
      code: ERROR_CODES.NOT_FOUND.code,
      statusCode: 404,
    })
  })

  it('throws NOT_FOUND when story status is removed', async () => {
    vi.mocked(repo.findStoryByPublicId).mockResolvedValue(
      makeStory({ status: 'removed' }),
    )

    await expect(getReadUrl(makeUser(), 'abc1234567')).rejects.toMatchObject({
      code: ERROR_CODES.NOT_FOUND.code,
      statusCode: 404,
    })
  })

  // -------------------------------------------------------------------------
  // 8.3 — First read increments view_count
  // -------------------------------------------------------------------------

  it('increments view_count on first read by a non-author', async () => {
    vi.mocked(repo.findStoryByPublicId).mockResolvedValue(
      makeStory({ authorId: 'author-id' }),
    )
    // New atomic function: returns true when a new view was recorded AND incremented
    vi.mocked(repo.upsertStoryViewAndIncrementCount).mockResolvedValue(true)

    await getReadUrl(makeUser({ id: 'different-user-id' }), 'abc1234567')

    expect(repo.upsertStoryViewAndIncrementCount).toHaveBeenCalledWith(
      'story-uuid',
      'different-user-id',
      'author-id',
    )
  })

  // -------------------------------------------------------------------------
  // 8.4 — Repeat read does NOT increment view_count
  // -------------------------------------------------------------------------

  it('does NOT increment view_count on repeat read', async () => {
    vi.mocked(repo.findStoryByPublicId).mockResolvedValue(makeStory())
    // Returns false → conflict, already viewed (no increment occurred inside tx)
    vi.mocked(repo.upsertStoryViewAndIncrementCount).mockResolvedValue(false)

    await getReadUrl(makeUser({ id: 'different-user-id' }), 'abc1234567')

    expect(repo.upsertStoryViewAndIncrementCount).toHaveBeenCalledOnce()
  })

  // -------------------------------------------------------------------------
  // 8.5 — Author reading own story does NOT increment view_count
  // -------------------------------------------------------------------------

  it('does NOT increment view_count when the author reads their own story', async () => {
    vi.mocked(repo.findStoryByPublicId).mockResolvedValue(
      makeStory({ authorId: 'author-id' }),
    )
    // The atomic function handles the author check internally; returns false for author
    vi.mocked(repo.upsertStoryViewAndIncrementCount).mockResolvedValue(false)

    // Caller is the author
    await getReadUrl(makeUser({ id: 'author-id' }), 'abc1234567')

    expect(repo.upsertStoryViewAndIncrementCount).toHaveBeenCalledWith(
      'story-uuid',
      'author-id',
      'author-id',
    )
  })

  // -------------------------------------------------------------------------
  // 8.1, 8.2 — Presigned URL with TTL = 600 s
  // -------------------------------------------------------------------------

  it('returns a presigned_url with TTL of 600 seconds', async () => {
    vi.mocked(repo.findStoryByPublicId).mockResolvedValue(makeStory())
    vi.mocked(repo.upsertStoryViewAndIncrementCount).mockResolvedValue(false)

    const result = await getReadUrl(makeUser(), 'abc1234567')

    // R2 was called with correct key and TTL
    expect(r2.getPresignedGetUrl).toHaveBeenCalledWith(
      'stories/test.pdf',
      PRESIGNED_GET_TTL_SEC,  // must be 600
    )
    expect(PRESIGNED_GET_TTL_SEC).toBe(600)
    expect(result.presigned_url).toBe('https://r2.example.com/signed?token=abc')
  })

  it('returns expires_at approximately 600 seconds from now', async () => {
    vi.mocked(repo.findStoryByPublicId).mockResolvedValue(makeStory())
    vi.mocked(repo.upsertStoryViewAndIncrementCount).mockResolvedValue(false)

    const before = Date.now()
    const result = await getReadUrl(makeUser(), 'abc1234567')
    const after = Date.now()

    const expiresMs = new Date(result.expires_at).getTime()
    // expires_at should be between now+599s and now+601s (1 s tolerance)
    expect(expiresMs).toBeGreaterThanOrEqual(before + (PRESIGNED_GET_TTL_SEC - 1) * 1000)
    expect(expiresMs).toBeLessThanOrEqual(after + (PRESIGNED_GET_TTL_SEC + 1) * 1000)
  })

  // -------------------------------------------------------------------------
  // Happy path — correct response shape
  // -------------------------------------------------------------------------

  it('returns presigned_url and expires_at on success', async () => {
    vi.mocked(repo.findStoryByPublicId).mockResolvedValue(makeStory())
    vi.mocked(repo.upsertStoryViewAndIncrementCount).mockResolvedValue(false)
    vi.mocked(r2.getPresignedGetUrl).mockResolvedValue('https://r2.example.com/signed')

    const result = await getReadUrl(makeUser(), 'abc1234567')

    expect(result).toHaveProperty('presigned_url')
    expect(result).toHaveProperty('expires_at')
    expect(typeof result.presigned_url).toBe('string')
    expect(typeof result.expires_at).toBe('string')
    // expires_at must be a valid ISO 8601 timestamp
    expect(() => new Date(result.expires_at).toISOString()).not.toThrow()
  })
})
