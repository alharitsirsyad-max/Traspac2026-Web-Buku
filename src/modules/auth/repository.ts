/**
 * Auth repository — all Drizzle queries for auth-related tables.
 *
 * Requirements: 1.1, 2.1, 4.1
 */

import { eq, and, isNull, lte, or, gt } from 'drizzle-orm'
import { db } from '../../db/index.js'
import {
  users,
  sessions,
  emailVerificationTokens,
} from '../../db/schema/users.js'
import { userSanctions } from '../../db/schema/sanctions.js'

// ---------------------------------------------------------------------------
// Types inferred from schema
// ---------------------------------------------------------------------------
export type SelectUser = typeof users.$inferSelect
export type SelectSession = typeof sessions.$inferSelect
export type SelectEmailVerificationToken =
  typeof emailVerificationTokens.$inferSelect
export type SelectUserSanction = typeof userSanctions.$inferSelect

export interface CreateUserInput {
  email: string
  passwordHash: string | null
  displayName: string
  emailVerifiedAt?: Date | null
}

export interface CreateSessionInput {
  id: string
  userId: string
  expiresAt: Date
  userAgent?: string
}

export interface CreateVerificationTokenInput {
  tokenHash: string
  userId: string
  expiresAt: Date
}

// ---------------------------------------------------------------------------
// Users
// ---------------------------------------------------------------------------

export async function findUserByEmail(
  email: string,
): Promise<SelectUser | undefined> {
  return db.query.users.findFirst({
    where: eq(users.email, email),
  })
}

export async function findUserById(
  userId: string,
): Promise<SelectUser | undefined> {
  return db.query.users.findFirst({
    where: eq(users.id, userId),
  })
}

export async function createUser(
  input: CreateUserInput,
): Promise<SelectUser> {
  const [created] = await db
    .insert(users)
    .values({
      email: input.email,
      passwordHash: input.passwordHash,
      displayName: input.displayName,
      emailVerifiedAt: input.emailVerifiedAt ?? null,
    })
    .returning()

  if (!created) {
    throw new Error('Failed to create user — no row returned')
  }

  return created
}

export async function markEmailVerified(userId: string): Promise<void> {
  await db
    .update(users)
    .set({ emailVerifiedAt: new Date() })
    .where(eq(users.id, userId))
}

// ---------------------------------------------------------------------------
// Sessions
// ---------------------------------------------------------------------------

export async function createSession(
  input: CreateSessionInput,
): Promise<void> {
  await db.insert(sessions).values({
    id: input.id,
    userId: input.userId,
    expiresAt: input.expiresAt,
    userAgent: input.userAgent,
  })
}

export async function deleteSession(sessionId: string): Promise<void> {
  await db.delete(sessions).where(eq(sessions.id, sessionId))
}

export async function findSessionById(
  sessionId: string,
): Promise<SelectSession | undefined> {
  return db.query.sessions.findFirst({
    where: eq(sessions.id, sessionId),
  })
}

// ---------------------------------------------------------------------------
// Email verification tokens
// ---------------------------------------------------------------------------

export async function findVerificationToken(
  tokenHash: string,
): Promise<SelectEmailVerificationToken | undefined> {
  return db.query.emailVerificationTokens.findFirst({
    where: eq(emailVerificationTokens.tokenHash, tokenHash),
  })
}

export async function createVerificationToken(
  input: CreateVerificationTokenInput,
): Promise<void> {
  await db.insert(emailVerificationTokens).values({
    tokenHash: input.tokenHash,
    userId: input.userId,
    expiresAt: input.expiresAt,
  })
}

export async function markTokenUsed(tokenHash: string): Promise<void> {
  await db
    .update(emailVerificationTokens)
    .set({ usedAt: new Date() })
    .where(eq(emailVerificationTokens.tokenHash, tokenHash))
}

// ---------------------------------------------------------------------------
// Google OAuth
// ---------------------------------------------------------------------------

export async function findUserByGoogleId(
  googleId: string,
): Promise<SelectUser | undefined> {
  return db.query.users.findFirst({
    where: eq(users.googleId, googleId),
  })
}

export async function linkGoogleId(
  userId: string,
  googleId: string,
): Promise<void> {
  await db
    .update(users)
    .set({ googleId })
    .where(eq(users.id, userId))
}

// ---------------------------------------------------------------------------
// Sanctions
// ---------------------------------------------------------------------------

export async function findActiveSanction(
  userId: string,
): Promise<SelectUserSanction | undefined> {
  const now = new Date()
  return db.query.userSanctions.findFirst({
    where: and(
      eq(userSanctions.userId, userId),
      isNull(userSanctions.revokedAt),
      lte(userSanctions.effectiveAt, now),
      or(
        isNull(userSanctions.expiresAt),
        gt(userSanctions.expiresAt, now),
      ),
    ),
  })
}
