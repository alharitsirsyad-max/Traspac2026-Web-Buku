/**
 * Test helper — creates test users and session cookies for integration tests.
 */

import crypto from 'node:crypto'
import * as argon2 from 'argon2'
import { db } from '../../src/db/index.js'
import { users, sessions } from '../../src/db/schema/users.js'
import { config } from '../../src/config/env.js'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface TestUser {
  id: string
  email: string
  displayName: string
  role: 'user' | 'admin'
}

// ---------------------------------------------------------------------------
// createTestSession — creates a session for an existing userId, returns cookie string
// ---------------------------------------------------------------------------
export async function createTestSession(userId: string): Promise<string> {
  const rawToken = crypto.randomBytes(32).toString('base64url')
  const sessionId = crypto.createHash('sha256').update(rawToken).digest('hex')

  const expiresAt = new Date()
  expiresAt.setDate(expiresAt.getDate() + 30)

  await db.insert(sessions).values({
    id: sessionId,
    userId,
    expiresAt,
    userAgent: 'test-agent',
  })

  return `${config.SESSION_COOKIE_NAME}=${rawToken}`
}

// ---------------------------------------------------------------------------
// createTestUser — creates a user + session, returns user info and cookie string
// ---------------------------------------------------------------------------
export async function createTestUser(
  role: 'user' | 'admin' = 'user',
  overrides: Partial<{ email: string; displayName: string }> = {},
): Promise<{ user: TestUser; sessionCookie: string }> {
  const uniqueSuffix = crypto.randomBytes(4).toString('hex')
  const email = overrides.email ?? `test-${uniqueSuffix}@example.com`
  const displayName = overrides.displayName ?? `Test User ${uniqueSuffix}`

  const passwordHash = await argon2.hash('TestPassword123!', {
    type: argon2.argon2id,
  })

  const [inserted] = await db
    .insert(users)
    .values({
      email,
      displayName,
      passwordHash,
      emailVerifiedAt: new Date(),
      role,
    })
    .returning({
      id: users.id,
      email: users.email,
      displayName: users.displayName,
      role: users.role,
    })

  if (!inserted) {
    throw new Error('Failed to create test user')
  }

  const sessionCookie = await createTestSession(inserted.id)

  return {
    user: inserted as TestUser,
    sessionCookie,
  }
}
