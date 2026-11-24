/**
 * Auth routes plugin.
 *
 * Registers:
 *  POST /auth/register
 *  POST /auth/verify-email
 *  POST /auth/resend-verification
 *  POST /auth/login
 *  POST /auth/logout
 *
 * Requirements: 1.7, 2.1, 4.1, 21.3
 */

import crypto from 'node:crypto'
import type { FastifyInstance } from 'fastify'
import type { PgBoss } from 'pg-boss'
import { RATE_LIMIT_LOGIN } from '../../config/constants.js'
import { config } from '../../config/env.js'
import { AppError, ERROR_CODES } from '../../lib/errors.js'
import { authenticate } from '../../middleware/authenticate.js'
import { createAuthService } from './service.js'
import { createGoogleOAuthService } from './google.js'
import {
  RegisterBody,
  LoginBody,
  VerifyEmailBody,
  ResendBody,
} from './schema.js'

// ---------------------------------------------------------------------------
// Cookie options (shared across login / logout)
// ---------------------------------------------------------------------------
const COOKIE_OPTS = {
  httpOnly: true,
  secure: true,
  sameSite: 'lax' as const,
  path: '/',
}

// ---------------------------------------------------------------------------
// Plugin factory
// ---------------------------------------------------------------------------
export async function authRoutes(
  app: FastifyInstance,
  options: { boss: PgBoss },
): Promise<void> {
  const service = createAuthService(options.boss)
  const googleService = createGoogleOAuthService(options.boss)

  // Short-lived cookies for OAuth state/PKCE (10 minutes)
  const OAUTH_COOKIE_OPTS = {
    httpOnly: true,
    secure: true,
    sameSite: 'lax' as const,
    path: '/',
    maxAge: 600,
  }

  // -------------------------------------------------------------------------
  // POST /auth/register
  // -------------------------------------------------------------------------
  app.post('/auth/register', {
    config: { rateLimit: RATE_LIMIT_LOGIN },
    schema: { body: RegisterBody },
    handler: async (request, reply) => {
      const body = RegisterBody.parse(request.body)
      await service.register({
        email: body.email,
        password: body.password,
        display_name: body.display_name,
      })
      return reply.status(201).send({
        message: 'Registration successful. Please verify your email.',
      })
    },
  })

  // -------------------------------------------------------------------------
  // POST /auth/verify-email
  // -------------------------------------------------------------------------
  app.post('/auth/verify-email', {
    schema: { body: VerifyEmailBody },
    handler: async (request, reply) => {
      const body = VerifyEmailBody.parse(request.body)
      await service.verifyEmail(body.token)
      return reply.status(200).send({ message: 'Email verified.' })
    },
  })

  // -------------------------------------------------------------------------
  // POST /auth/resend-verification
  // -------------------------------------------------------------------------
  app.post('/auth/resend-verification', {
    config: { rateLimit: RATE_LIMIT_LOGIN },
    schema: { body: ResendBody },
    handler: async (request, reply) => {
      const body = ResendBody.parse(request.body)
      await service.resendVerification(body.email)
      return reply.status(200).send({ message: 'Verification email sent.' })
    },
  })

  // -------------------------------------------------------------------------
  // POST /auth/login
  // -------------------------------------------------------------------------
  app.post('/auth/login', {
    config: { rateLimit: RATE_LIMIT_LOGIN },
    schema: { body: LoginBody },
    handler: async (request, reply) => {
      const body = LoginBody.parse(request.body)
      const userAgent =
        typeof request.headers['user-agent'] === 'string'
          ? request.headers['user-agent']
          : undefined

      const rawToken = await service.loginWithEmail(
        { email: body.email, password: body.password },
        userAgent,
      )

      reply.setCookie(config.SESSION_COOKIE_NAME, rawToken, COOKIE_OPTS)
      return reply.status(200).send({ message: 'Login successful.' })
    },
  })

  // -------------------------------------------------------------------------
  // POST /auth/logout
  // -------------------------------------------------------------------------
  app.post('/auth/logout', {
    preHandler: authenticate,
    handler: async (request, reply) => {
      const rawToken: string | undefined =
        request.cookies[config.SESSION_COOKIE_NAME]

      if (rawToken) {
        const sessionId = crypto
          .createHash('sha256')
          .update(rawToken)
          .digest('hex')
        await service.logout(sessionId)
      }

      reply.clearCookie(config.SESSION_COOKIE_NAME, { path: '/' })
      return reply.status(200).send({ message: 'Logged out.' })
    },
  })

  // -------------------------------------------------------------------------
  // GET /auth/google — initiate OAuth flow (req 3.1)
  // -------------------------------------------------------------------------
  app.get('/auth/google', {
    handler: async (_request, reply) => {
      const { url, state, codeVerifier } =
        await googleService.startGoogleOAuth()

      reply.setCookie('oauth_state', state, OAUTH_COOKIE_OPTS)
      reply.setCookie('oauth_code_verifier', codeVerifier, OAUTH_COOKIE_OPTS)

      return reply.redirect(url)
    },
  })

  // -------------------------------------------------------------------------
  // GET /auth/google/callback — handle OAuth callback (req 3.1, 3.2)
  // -------------------------------------------------------------------------
  app.get('/auth/google/callback', {
    handler: async (request, reply) => {
      const query = request.query as {
        code?: string
        state?: string
        error?: string
      }

      if (query.error !== undefined || !query.code || !query.state) {
        throw new AppError(ERROR_CODES.FORBIDDEN)
      }

      const cookieState = request.cookies['oauth_state']
      const codeVerifier = request.cookies['oauth_code_verifier']

      if (!cookieState || !codeVerifier) {
        throw new AppError(ERROR_CODES.FORBIDDEN)
      }

      const rawToken = await googleService.finishGoogleOAuth(
        query.code,
        query.state,
        cookieState,
        codeVerifier,
      )

      // Clear OAuth cookies
      reply.clearCookie('oauth_state', { path: '/' })
      reply.clearCookie('oauth_code_verifier', { path: '/' })

      // Set session cookie
      reply.setCookie(config.SESSION_COOKIE_NAME, rawToken, COOKIE_OPTS)

      // Redirect back to frontend after successful OAuth login
      return reply.redirect(config.FRONTEND_ORIGIN)
    },
  })
}
