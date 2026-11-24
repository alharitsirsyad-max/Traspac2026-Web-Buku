/**
 * Anon Serializer — central privacy guard for all public responses.
 *
 * All public-facing endpoints that return story, review, or message data
 * MUST pass the data through these pure functions before returning it to
 * the caller.  Admin callers bypass the anonymity filter.
 *
 * Rules:
 *  - story.is_anonymous = true + caller != admin
 *      → remove author_id, author.email, author.avatar_url, author.bio
 *      → set author.display_name = "Penulis Anonim"
 *  - review.is_anonymous = true + caller != admin
 *      → remove user_id, user.email, user.avatar_url, user.bio
 *      → set reviewer.display_name = "Anonim #<anon_number>"
 *  - message: always set is_author_reply; apply anon mask when appropriate
 *
 * All functions are pure (no side effects, no DB access).
 *
 * Requirements: 13.1, 13.2, 13.3, 13.4, 13.5
 */

// ---------------------------------------------------------------------------
// Role type — only 'admin' bypasses the filter
// ---------------------------------------------------------------------------
export type CallerRole = 'user' | 'admin'

// ---------------------------------------------------------------------------
// Input / output shapes
// ---------------------------------------------------------------------------

export interface AuthorPublic {
  display_name: string
  email?: string | null
  avatar_url?: string | null
  bio?: string | null
}

export interface StoryWithAuthor {
  author_id: string
  is_anonymous: boolean
  author: AuthorPublic
  [key: string]: unknown
}

export interface SerializedStory extends Omit<StoryWithAuthor, 'author_id' | 'author'> {
  author_id?: string | null
  author: AuthorPublic
}

export interface ReviewWithUser {
  user_id: string
  is_anonymous: boolean
  anon_number?: number | null
  user: AuthorPublic
  [key: string]: unknown
}

export interface SerializedReview extends Omit<ReviewWithUser, 'user_id' | 'user'> {
  user_id?: string | null
  user: AuthorPublic
}

export interface MessageWithUser {
  user_id: string
  is_anonymous: boolean
  anon_number?: number | null
  user: AuthorPublic
  [key: string]: unknown
}

export interface SerializedMessage extends Omit<MessageWithUser, 'user_id' | 'user'> {
  user_id?: string | null
  is_author_reply: boolean
  user: AuthorPublic
}

// ---------------------------------------------------------------------------
// serializeStory
// ---------------------------------------------------------------------------

/**
 * Applies anonymity rules to a story.
 *
 * @param story      The raw story object joined with author data.
 * @param callerRole Role of the caller — 'admin' sees real identity.
 */
export function serializeStory(
  story: StoryWithAuthor,
  callerRole: CallerRole,
): SerializedStory {
  if (!story.is_anonymous || callerRole === 'admin') {
    // Return as-is; spread to avoid mutating the original
    return { ...story }
  }

  const safeAuthor: AuthorPublic = { display_name: 'Penulis Anonim' }

  return {
    ...story,
    author_id: null,
    author: safeAuthor,
  }
}

// ---------------------------------------------------------------------------
// serializeReview
// ---------------------------------------------------------------------------

/**
 * Applies anonymity rules to a review.
 *
 * @param review     The raw review object joined with user data.
 * @param callerRole Role of the caller — 'admin' sees real identity.
 */
export function serializeReview(
  review: ReviewWithUser,
  callerRole: CallerRole,
): SerializedReview {
  if (!review.is_anonymous || callerRole === 'admin') {
    return { ...review }
  }

  const safeUser: AuthorPublic = {
    display_name: `Anonim #${review.anon_number ?? '?'}`,
  }

  return {
    ...review,
    user_id: null,
    user: safeUser,
  }
}

// ---------------------------------------------------------------------------
// serializeMessage
// ---------------------------------------------------------------------------

/**
 * Applies anonymity rules to a message and sets is_author_reply.
 *
 * @param message       The raw message object joined with user data.
 * @param storyAuthorId The UUID of the story author, used to detect author replies.
 * @param callerRole    Role of the caller — 'admin' sees real identity.
 */
export function serializeMessage(
  message: MessageWithUser,
  storyAuthorId: string,
  callerRole: CallerRole,
): SerializedMessage {
  const isAuthorReply = message.user_id === storyAuthorId

  if (!message.is_anonymous || callerRole === 'admin') {
    return { ...message, is_author_reply: isAuthorReply }
  }

  const safeUser: AuthorPublic = {
    display_name: `Anonim #${message.anon_number ?? '?'}`,
  }

  return {
    ...message,
    user_id: null,
    is_author_reply: isAuthorReply,
    user: safeUser,
  }
}
