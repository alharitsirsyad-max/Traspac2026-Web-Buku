/**
 * Fastify application factory.
 *
 * Registers all plugins, middleware, routes, and the global error handler.
 * Does NOT bind to a port — that is the responsibility of server.ts.
 */

import fastify from 'fastify'
import { serializerCompiler, validatorCompiler } from 'fastify-type-provider-zod'
import helmet from '@fastify/helmet'
import cors from '@fastify/cors'
import rateLimit from '@fastify/rate-limit'
import cookie from '@fastify/cookie'
import sensible from '@fastify/sensible'
import { ZodError } from 'zod'
import type { PgBoss } from 'pg-boss'
import { config } from './config/env.js'
import { AppError } from './lib/errors.js'
import { authRoutes } from './modules/auth/routes.js'
import { masterRoutes } from './modules/stories/master-routes.js'
import { storiesRoutes } from './modules/stories/routes.js'
import { reviewsRoutes } from './modules/reviews/routes.js'
import { usersRoutes } from './modules/users/routes.js'
import { notificationsRoutes } from './modules/notifications/routes.js'
import { reportsRoutes } from './modules/reports/routes.js'
import { adminRoutes } from './modules/admin/routes.js'

// ---------------------------------------------------------------------------
// Build the Fastify app (call once from server.ts)
// ---------------------------------------------------------------------------
export function buildApp(options?: { boss?: PgBoss }) {
  const app = fastify({
    logger: {
      level: 'info',
      // Never log raw request body — could contain passwords / tokens
      redact: ['req.headers.authorization', 'req.headers.cookie'],
    },
    // Expose request id on every request (useful for error correlation)
    genReqId: (req) => {
      const existing = req.headers['x-request-id']
      if (typeof existing === 'string' && existing.length > 0) return existing
      return crypto.randomUUID()
    },
    requestIdHeader: 'x-request-id',
    requestIdLogLabel: 'requestId',
  })

  // ---------------------------------------------------------------------------
  // Type provider: Zod schemas validate / serialize route schemas automatically
  // ---------------------------------------------------------------------------
  app.setValidatorCompiler(validatorCompiler)
  app.setSerializerCompiler(serializerCompiler)

  // ---------------------------------------------------------------------------
  // Plugins
  // ---------------------------------------------------------------------------

  // Security headers
  void app.register(helmet)

  // CORS — only allow our frontend origin; send credentials (session cookie)
  void app.register(cors, {
    origin: config.FRONTEND_ORIGIN,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  })

  // Global rate limit (loose; routes may add stricter per-endpoint limits)
  void app.register(rateLimit, {
    max: 200,
    timeWindow: '1 minute',
    // Customise the error response to match our error contract
    errorResponseBuilder: (_req, context) => ({
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: `Too many requests. Please slow down. Retry after ${String(context.after)}.`,
      },
    }),
  })

  // Cookie parsing (needed by authenticate middleware)
  void app.register(cookie)

  // Sensible: adds reply helpers (.notFound(), .badRequest(), etc.)
  void app.register(sensible)

  // ---------------------------------------------------------------------------
  // CSRF protection — validate Origin header on all mutating requests
  // ---------------------------------------------------------------------------
  app.addHook('onRequest', async (request, reply) => {
    const method = request.method.toUpperCase()
    if (!['POST', 'PATCH', 'PUT', 'DELETE'].includes(method)) return

    // Skip health check
    if (request.url === '/health') return

    const origin = request.headers['origin']
    if (origin && origin !== config.FRONTEND_ORIGIN) {
      return reply.status(403).send({
        error: { code: 'FORBIDDEN', message: 'Invalid origin' },
      })
    }
  })

  // ---------------------------------------------------------------------------
  // Routes
  // ---------------------------------------------------------------------------

  // Health endpoint — public, no auth
  app.get('/health', async (_req, reply) => {
    return reply.status(200).send({
      status: 'ok',
      timestamp: new Date().toISOString(),
    })
  })

  // All API routes under /api/v1 prefix
  void app.register(
    async (api) => {
      // Master data routes — genres and age ratings (no boss dependency)
      void api.register(masterRoutes)

      // Stories routes — upload-url + confirm upload
      void api.register(storiesRoutes)

      // Reviews & Messages routes
      void api.register(reviewsRoutes)

      // Users / Profile / Dashboard routes
      void api.register(usersRoutes)

      // Notifications routes
      void api.register(notificationsRoutes)

      // Reports routes
      void api.register(reportsRoutes)

      // Admin routes — user management + report moderation
      void api.register(adminRoutes)

      // Auth routes — register/login/logout/email verification
      if (options?.boss) {
        void api.register(authRoutes, { boss: options.boss })
      } else {
        // Register auth routes with a deferred boss — useful for build/type-check.
        // In production, server.ts always passes a boss instance.
        void api.register(async (instance) => {
          // Auth routes require a boss instance. Skip registration if not provided.
          instance.log.warn(
            'Auth routes not registered: no pg-boss instance provided to buildApp()',
          )
        })
      }
    },
    { prefix: '/api/v1' },
  )

  // ---------------------------------------------------------------------------
  // Global error handler
  // ---------------------------------------------------------------------------
  app.setErrorHandler((error: Error & { statusCode?: number; code?: string }, request, reply) => {
    // Log error context — never log passwords / tokens / cookies
    request.log.error({
      requestId: request.id,
      err: error.message,
      stack: error.stack,
      url: request.url,
      method: request.method,
    })

    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({
        error: { code: error.code, message: error.message },
      })
    }

    if (error instanceof ZodError) {
      const message = error.issues
        .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
        .join('; ')
      return reply.status(400).send({
        error: { code: 'INVALID_INPUT', message },
      })
    }

    // Rate limit error from @fastify/rate-limit comes through here as a
    // Fastify error with statusCode 429 — forward it as-is to preserve our
    // custom errorResponseBuilder output.
    if ('statusCode' in error && (error as { statusCode: number }).statusCode === 429) {
      return reply.status(429).send(error)
    }

    // Catch-all: do NOT leak implementation details
    return reply.status(500).send({
      error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred.' },
    })
  })

  return app
}

export type FastifyApp = ReturnType<typeof buildApp>
