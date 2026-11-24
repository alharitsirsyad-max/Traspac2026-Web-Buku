/**
 * Application error infrastructure.
 *
 * Usage:
 *   throw new AppError(ERROR_CODES.UNAUTHORIZED)
 *   throw new AppError(ERROR_CODES.NOT_FOUND)     // override message if needed via spread
 */

export interface ErrorDefinition {
  readonly code: string
  readonly message: string
  readonly statusCode: number
}

export class AppError extends Error {
  readonly code: string
  readonly statusCode: number

  constructor({ code, message, statusCode }: ErrorDefinition) {
    super(message)
    this.name = 'AppError'
    this.code = code
    this.statusCode = statusCode

    // Restore prototype chain for instanceof checks
    Object.setPrototypeOf(this, new.target.prototype)
  }
}

/**
 * Canonical error code registry.
 * Each entry carries the HTTP status code so callers never have to
 * hard-code status numbers outside of this file.
 */
export const ERROR_CODES = {
  // --- Auth ---
  UNAUTHORIZED: {
    code: 'UNAUTHORIZED',
    message: 'Authentication required.',
    statusCode: 401,
  },
  EMAIL_NOT_VERIFIED: {
    code: 'EMAIL_NOT_VERIFIED',
    message: 'Email address has not been verified.',
    statusCode: 401,
  },
  SESSION_EXPIRED: {
    code: 'SESSION_EXPIRED',
    message: 'Your session has expired. Please log in again.',
    statusCode: 401,
  },

  // --- Authorization ---
  FORBIDDEN: {
    code: 'FORBIDDEN',
    message: 'You do not have permission to perform this action.',
    statusCode: 403,
  },
  ACCOUNT_BLOCKED: {
    code: 'ACCOUNT_BLOCKED',
    message: 'Your account has been blocked.',
    statusCode: 403,
  },
  SELF_REVIEW: {
    code: 'SELF_REVIEW',
    message: 'You cannot review your own story.',
    statusCode: 403,
  },
  REVIEW_REQUIRED: {
    code: 'REVIEW_REQUIRED',
    message: 'You must leave a review before sending messages.',
    statusCode: 403,
  },
  SELF_REPORT: {
    code: 'SELF_REPORT',
    message: 'You cannot report your own content.',
    statusCode: 403,
  },

  // --- Not found ---
  NOT_FOUND: {
    code: 'NOT_FOUND',
    message: 'The requested resource was not found.',
    statusCode: 404,
  },

  // --- Conflict ---
  CONFLICT: {
    code: 'CONFLICT',
    message: 'A conflict occurred with the current state of the resource.',
    statusCode: 409,
  },
  ALREADY_REVIEWED: {
    code: 'ALREADY_REVIEWED',
    message: 'You have already reviewed this story.',
    statusCode: 409,
  },
  DUPLICATE_REPORT: {
    code: 'DUPLICATE_REPORT',
    message: 'You have already reported this content.',
    statusCode: 409,
  },
  INVALID_STATUS_TRANSITION: {
    code: 'INVALID_STATUS_TRANSITION',
    message: 'This status transition is not allowed.',
    statusCode: 409,
  },
  SANCTION_EXISTS: {
    code: 'SANCTION_EXISTS',
    message: 'An active or pending sanction already exists for this user.',
    statusCode: 409,
  },

  // --- Input validation ---
  INVALID_INPUT: {
    code: 'INVALID_INPUT',
    message: 'The provided input is invalid.',
    statusCode: 400,
  },
  INVALID_FILE_TYPE: {
    code: 'INVALID_FILE_TYPE',
    message: 'The uploaded file type is not allowed.',
    statusCode: 400,
  },
  INVALID_PDF: {
    code: 'INVALID_PDF',
    message: 'The uploaded file is not a valid PDF.',
    statusCode: 400,
  },
  UPLOAD_TOKEN_INVALID: {
    code: 'UPLOAD_TOKEN_INVALID',
    message: 'The upload token is invalid or has expired.',
    statusCode: 400,
  },

  // --- Rate limiting ---
  RATE_LIMIT_EXCEEDED: {
    code: 'RATE_LIMIT_EXCEEDED',
    message: 'Too many requests. Please slow down.',
    statusCode: 429,
  },
  UPLOAD_LIMIT_EXCEEDED: {
    code: 'UPLOAD_LIMIT_EXCEEDED',
    message: 'You have exceeded the daily upload limit.',
    statusCode: 429,
  },

  // --- Server ---
  INTERNAL_ERROR: {
    code: 'INTERNAL_ERROR',
    message: 'An unexpected error occurred. Please try again later.',
    statusCode: 500,
  },
} as const satisfies Record<string, ErrorDefinition>

export type ErrorCode = keyof typeof ERROR_CODES
