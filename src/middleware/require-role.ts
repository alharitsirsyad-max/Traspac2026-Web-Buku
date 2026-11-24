/**
 * requireRole — factory that returns a preHandler hook enforcing a minimum role.
 *
 * Usage:
 *   app.get('/admin/users', { preHandler: [authenticate, requireRole('admin')] }, handler)
 *
 * Throws AppError(FORBIDDEN) if the authenticated user does not have the
 * required role. Must be used AFTER authenticate (request.user must be set).
 *
 * Requirements: 6.2, 14.5
 */

import { FastifyRequest, FastifyReply, preHandlerHookHandler } from 'fastify'
import { AppError, ERROR_CODES } from '../lib/errors.js'

type AllowedRole = 'admin'

export function requireRole(role: AllowedRole): preHandlerHookHandler {
  return function checkRole(
    request: FastifyRequest,
    _reply: FastifyReply,
    done: (err?: Error) => void,
  ): void {
    if (request.user.role !== role) {
      done(new AppError(ERROR_CODES.FORBIDDEN))
      return
    }
    done()
  }
}
