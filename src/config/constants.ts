/**
 * Application-wide constants.
 * Pure values — no logic, no side effects.
 */

/** Maximum allowed PDF upload size in megabytes. */
export const MAX_PDF_MB = 10;

/** Maximum allowed avatar image upload size in megabytes. */
export const MAX_AVATAR_MB = 2;

/**
 * Strict rate limit config for login / register / resend-OTP endpoints (per IP).
 * Compatible with `@fastify/rate-limit` plugin options.
 */
export const RATE_LIMIT_LOGIN: { max: number; timeWindow: string } = {
  max: 10,
  timeWindow: "15 minutes",
};

/** Maximum number of PDF uploads allowed per user per day. */
export const RATE_LIMIT_UPLOAD_PER_DAY = 5;

/** Maximum number of chat/review messages a user may send per minute. */
export const RATE_LIMIT_MESSAGES_PER_MIN = 10;

/** Maximum number of content reports a user may submit per day. */
export const RATE_LIMIT_REPORTS_PER_DAY = 10;

/** Session (auth cookie) time-to-live in days. */
export const SESSION_TTL_DAYS = 30;

/** Expiry in seconds for S3 pre-signed PUT URLs (upload). */
export const PRESIGNED_PUT_TTL_SEC = 900; // 15 minutes

/** Expiry in seconds for S3 pre-signed GET URLs (download/view). */
export const PRESIGNED_GET_TTL_SEC = 600; // 10 minutes
