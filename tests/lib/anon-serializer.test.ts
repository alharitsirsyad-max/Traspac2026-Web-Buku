/**
 * Unit tests for src/lib/anon-serializer.ts
 *
 * These are pure-function tests — no DB, no mocks needed.
 *
 * Requirements: 13.1, 13.2, 13.3, 13.4, 13.5
 */

import { describe, it, expect } from 'vitest'
import {
  serializeStory,
  serializeReview,
  serializeMessage,
  type StoryWithAuthor,
  type ReviewWithUser,
  type MessageWithUser,
} from '../../src/lib/anon-serializer.js'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeAuthor(overrides: Partial<{
  display_name: string; email: string; avatar_url: string; bio: string
}> = {}) {
  return {
    display_name: 'Real Author',
    email: 'author@example.com',
    avatar_url: 'https://cdn.example.com/avatar.jpg',
    bio: 'Some bio',
    ...overrides,
  }
}

function makeStory(overrides: Partial<StoryWithAuthor> = {}): StoryWithAuthor {
  return {
    id: 'story-id-1',
    author_id: 'user-id-1',
    is_anonymous: false,
    title: 'My Story',
    author: makeAuthor(),
    ...overrides,
  }
}

function makeReview(overrides: Partial<ReviewWithUser> = {}): ReviewWithUser {
  return {
    id: 'review-id-1',
    user_id: 'user-id-2',
    is_anonymous: false,
    anon_number: null,
    user: makeAuthor({ display_name: 'Reviewer', email: 'reviewer@example.com' }),
    ...overrides,
  }
}

function makeMessage(overrides: Partial<MessageWithUser> = {}): MessageWithUser {
  return {
    id: 'msg-id-1',
    user_id: 'user-id-3',
    is_anonymous: false,
    anon_number: null,
    user: makeAuthor({ display_name: 'Sender', email: 'sender@example.com' }),
    body: 'Hello',
    ...overrides,
  }
}

// ---------------------------------------------------------------------------
// serializeStory
// ---------------------------------------------------------------------------

describe('serializeStory', () => {
  it('non-anonymous story: returns all fields unchanged for user caller', () => {
    const story = makeStory({ is_anonymous: false })
    const result = serializeStory(story, 'user')

    expect(result.author_id).toBe('user-id-1')
    expect(result.author.display_name).toBe('Real Author')
    expect(result.author.email).toBe('author@example.com')
    expect(result.author.avatar_url).toBe('https://cdn.example.com/avatar.jpg')
    expect(result.author.bio).toBe('Some bio')
  })

  it('anonymous story + user caller: hides author_id and identity fields', () => {
    const story = makeStory({ is_anonymous: true, author_id: 'real-user-id' })
    const result = serializeStory(story, 'user')

    expect(result.author_id).toBeNull()
    expect(result.author.display_name).toBe('Penulis Anonim')
    expect(result.author.email).toBeUndefined()
    expect(result.author.avatar_url).toBeUndefined()
    expect(result.author.bio).toBeUndefined()
  })

  it('anonymous story + admin caller: reveals real identity', () => {
    const story = makeStory({ is_anonymous: true })
    const result = serializeStory(story, 'admin')

    expect(result.author_id).toBe('user-id-1')
    expect(result.author.email).toBe('author@example.com')
    expect(result.author.display_name).toBe('Real Author')
  })

  it('does not mutate the original story object', () => {
    const story = makeStory({ is_anonymous: true })
    const original = JSON.stringify(story)
    serializeStory(story, 'user')
    expect(JSON.stringify(story)).toBe(original)
  })

  it('preserves non-identity fields on anonymous story', () => {
    const story = makeStory({ is_anonymous: true, title: 'Special Title' })
    const result = serializeStory(story, 'user')
    expect(result.title).toBe('Special Title')
    expect(result.is_anonymous).toBe(true)
  })
})

// ---------------------------------------------------------------------------
// serializeReview
// ---------------------------------------------------------------------------

describe('serializeReview', () => {
  it('non-anonymous review + user caller: returns identity unchanged', () => {
    const review = makeReview({ is_anonymous: false })
    const result = serializeReview(review, 'user')

    expect(result.user_id).toBe('user-id-2')
    expect(result.user.email).toBe('reviewer@example.com')
    expect(result.user.display_name).toBe('Reviewer')
  })

  it('anonymous review + user caller: hides user_id, email, avatar, bio', () => {
    const review = makeReview({ is_anonymous: true, anon_number: 3 })
    const result = serializeReview(review, 'user')

    expect(result.user_id).toBeNull()
    expect(result.user.email).toBeUndefined()
    expect(result.user.avatar_url).toBeUndefined()
    expect(result.user.bio).toBeUndefined()
  })

  it('anonymous reviewer: display_name = "Anonim #<anon_number>"', () => {
    const review = makeReview({ is_anonymous: true, anon_number: 3 })
    const result = serializeReview(review, 'user')
    expect(result.user.display_name).toBe('Anonim #3')
  })

  it('anonymous reviewer anon_number = 1: display_name = "Anonim #1"', () => {
    const review = makeReview({ is_anonymous: true, anon_number: 1 })
    const result = serializeReview(review, 'user')
    expect(result.user.display_name).toBe('Anonim #1')
  })

  it('anonymous review + admin caller: shows real identity', () => {
    const review = makeReview({ is_anonymous: true, anon_number: 5 })
    const result = serializeReview(review, 'admin')

    expect(result.user_id).toBe('user-id-2')
    expect(result.user.email).toBe('reviewer@example.com')
    expect(result.user.display_name).toBe('Reviewer')
  })

  it('does not mutate the original review', () => {
    const review = makeReview({ is_anonymous: true, anon_number: 2 })
    const original = JSON.stringify(review)
    serializeReview(review, 'user')
    expect(JSON.stringify(review)).toBe(original)
  })
})

// ---------------------------------------------------------------------------
// serializeMessage
// ---------------------------------------------------------------------------

describe('serializeMessage', () => {
  const AUTHOR_ID = 'author-id-123'

  it('sets is_author_reply=true when message.user_id matches storyAuthorId', () => {
    const msg = makeMessage({ user_id: AUTHOR_ID, is_anonymous: false })
    const result = serializeMessage(msg, AUTHOR_ID, 'user')
    expect(result.is_author_reply).toBe(true)
  })

  it('sets is_author_reply=false when message.user_id differs from storyAuthorId', () => {
    const msg = makeMessage({ user_id: 'other-user', is_anonymous: false })
    const result = serializeMessage(msg, AUTHOR_ID, 'user')
    expect(result.is_author_reply).toBe(false)
  })

  it('non-anonymous message + user caller: identity visible', () => {
    const msg = makeMessage({ is_anonymous: false })
    const result = serializeMessage(msg, AUTHOR_ID, 'user')

    expect(result.user_id).toBe('user-id-3')
    expect(result.user.email).toBe('sender@example.com')
    expect(result.user.display_name).toBe('Sender')
  })

  it('anonymous message + user caller: hides user_id and identity fields', () => {
    const msg = makeMessage({ is_anonymous: true, anon_number: 2 })
    const result = serializeMessage(msg, AUTHOR_ID, 'user')

    expect(result.user_id).toBeNull()
    expect(result.user.email).toBeUndefined()
    expect(result.user.avatar_url).toBeUndefined()
    expect(result.user.bio).toBeUndefined()
  })

  it('anonymous message + user caller: display_name = "Anonim #<anon_number>"', () => {
    const msg = makeMessage({ is_anonymous: true, anon_number: 7 })
    const result = serializeMessage(msg, AUTHOR_ID, 'user')
    expect(result.user.display_name).toBe('Anonim #7')
  })

  it('anonymous message + admin caller: reveals real identity', () => {
    const msg = makeMessage({ is_anonymous: true, anon_number: 2, user_id: 'some-user' })
    const result = serializeMessage(msg, AUTHOR_ID, 'admin')

    expect(result.user_id).toBe('some-user')
    expect(result.user.email).toBe('sender@example.com')
  })

  it('does not mutate the original message', () => {
    const msg = makeMessage({ is_anonymous: true, anon_number: 1 })
    const original = JSON.stringify(msg)
    serializeMessage(msg, AUTHOR_ID, 'user')
    expect(JSON.stringify(msg)).toBe(original)
  })
})
