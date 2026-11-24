/**
 * Google OAuth service — Arctic PKCE flow.
 *
 * Handles the full OAuth2 authorization code + PKCE exchange with Google,
 * linking google_id to existing accounts or creating new ones as needed.
 *
 * Requirements: 3.1, 3.2, 3.3, 3.4, 3.5
 */

import crypto from 'node:crypto'
import { Google, generateState, generateCodeVerifier } from 'arctic'
import type { PgBoss } from 'pg-boss'
import { config } from '../../config/env.js'
import { SESSION_TTL_DAYS } from '../../config/constants.js'
import { AppError, ERROR_CODES } from '../../lib/errors.js'
import {
  findUserByEmail,
  findUserByGoogleId,
  createUser,
  createSession,
  linkGoogleId,
} from './repository.js'

// ---------------------------------------------------------------------------
// Helpers (kept local to avoid coupling with service.ts internals)
// ---------------------------------------------------------------------------

function sha256hex(data: string): string {
  return crypto.createHash('sha256').update(data).digest('hex')
}

function addDays(date: Date, days: number): Date {
  const result = new Date(date)
  result.setDate(result.getDate() + days)
  return result
}

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

export interface GoogleOAuthService {
  /**
   * Generate a Google authorization URL and PKCE artifacts.
   * The caller is responsible for storing `state` and `codeVerifier`
   * in short-lived cookies before redirecting the user.
   */
  startGoogleOAuth(): Promise<{
    url: string
    state: string
    codeVerifier: string
  }>

  /**
   * Exchange the authorization code for a session token.
   *
   * @param code           - The `code` query param from the callback URL.
   * @param receivedState  - The `state` query param from the callback URL.
   * @param cookieState    - The `oauth_state` cookie value (anti-CSRF).
   * @param codeVerifier   - The `oauth_code_verifier` cookie value (PKCE).
   * @returns              Raw session token (base64url) to set as cookie.
   */
  finishGoogleOAuth(
    code: string,
    receivedState: string,
    cookieState: string,
    codeVerifier: string,
  ): Promise<string>
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createGoogleOAuthService(_boss: PgBoss): GoogleOAuthService {
  const google = new Google(
    config.GOOGLE_CLIENT_ID,
    config.GOOGLE_CLIENT_SECRET,
    config.GOOGLE_REDIRECT_URI,
  )

  // -------------------------------------------------------------------------
  // startGoogleOAuth
  // -------------------------------------------------------------------------
  async function startGoogleOAuth(): Promise<{
    url: string
    state: string
    codeVerifier: string
  }> {
    const state = generateState()
    const codeVerifier = generateCodeVerifier()

    // createAuthorizationURL is synchronous in Arctic v3 — returns URL directly
    const url = google.createAuthorizationURL(state, codeVerifier, [
      'openid',
      'email',
      'profile',
    ])

    return { url: url.toString(), state, codeVerifier }
  }

  // -------------------------------------------------------------------------
  // finishGoogleOAuth
  // -------------------------------------------------------------------------
  async function finishGoogleOAuth(
    code: string,
    receivedState: string,
    cookieState: string,
    codeVerifier: string,
  ): Promise<string> {
    // Validate state to prevent CSRF (req 3.2)
    if (receivedState !== cookieState) {
      throw new AppError(ERROR_CODES.FORBIDDEN)
    }

    // Exchange code for tokens via PKCE (req 3.1)
    const tokens = await google.validateAuthorizationCode(code, codeVerifier)

    // Fetch user profile from Google's UserInfo endpoint (req 3.2)
    const response = await fetch(
      'https://openidconnect.googleapis.com/v1/userinfo',
      {
        headers: {
          Authorization: `Bearer ${tokens.accessToken()}`,
        },
      },
    )

    if (!response.ok) {
      throw new AppError(ERROR_CODES.FORBIDDEN)
    }

    const profile = (await response.json()) as {
      sub: string
      email: string
      name?: string
      email_verified?: boolean
    }

    const googleId = profile.sub
    const email = profile.email
    const displayName = profile.name ?? email.split('@')[0]

    // Resolve user — by googleId first, then by email (req 3.3, 3.4)
    let user = await findUserByGoogleId(googleId)

    if (!user) {
      const existingByEmail = await findUserByEmail(email)

      if (existingByEmail) {
        // Link google_id to the existing account (req 3.3)
        await linkGoogleId(existingByEmail.id, googleId)
        user = { ...existingByEmail, googleId }
      } else {
        // Create a new account — email is already verified via Google (req 3.4)
        user = await createUser({
          email,
          passwordHash: null,
          displayName,
          emailVerifiedAt: new Date(),
        })
        await linkGoogleId(user.id, googleId)
      }
    }

    // Create session (req 3.5)
    const rawToken = crypto.randomBytes(32).toString('base64url')
    const sessionId = sha256hex(rawToken)
    const expiresAt = addDays(new Date(), SESSION_TTL_DAYS)

    await createSession({ id: sessionId, userId: user.id, expiresAt })

    return rawToken
  }

  return { startGoogleOAuth, finishGoogleOAuth }
}
