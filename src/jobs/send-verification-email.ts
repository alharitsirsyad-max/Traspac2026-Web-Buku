/**
 * pg-boss job handler for 'send-verification-email'.
 *
 * Job data:
 *   userId  — the user's UUID (for logging/context)
 *   email   — recipient email address
 *   token   — raw (unhashed) verification token
 *
 * Errors are caught and logged, NOT rethrown, so pg-boss can retry
 * automatically based on its retry policy.
 *
 * Requirements: 1.1, 23.1
 */

import type { PgBoss } from 'pg-boss'
import { mailer } from '../lib/mailer.js'

// ---------------------------------------------------------------------------
// Job data shape
// ---------------------------------------------------------------------------
interface SendVerificationEmailData {
  userId: string
  email: string
  token: string
}

function isSendVerificationEmailData(
  value: unknown,
): value is SendVerificationEmailData {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as Record<string, unknown>)['userId'] === 'string' &&
    typeof (value as Record<string, unknown>)['email'] === 'string' &&
    typeof (value as Record<string, unknown>)['token'] === 'string'
  )
}

// ---------------------------------------------------------------------------
// Handler
// ---------------------------------------------------------------------------
export async function handleSendVerificationEmail(
  // pg-boss v10+ passes an array of jobs to the handler
  jobs: { id: string; data: unknown }[],
): Promise<void> {
  for (const job of jobs) {
    if (!isSendVerificationEmailData(job.data)) {
      console.error(
        '[send-verification-email] Invalid job data shape',
        job.id,
        job.data,
      )
      continue
    }

    const { email, token } = job.data

    try {
      await mailer.sendVerificationEmail(email, token)
    } catch (error) {
      // Log but do not rethrow — pg-boss will retry automatically
      console.error(
        '[send-verification-email] Failed to send email',
        { jobId: job.id, email },
        error,
      )
    }
  }
}

// ---------------------------------------------------------------------------
// Registration helper — call this when starting the pg-boss worker
// ---------------------------------------------------------------------------
export async function registerSendVerificationEmailWorker(
  boss: PgBoss,
): Promise<void> {
  await boss.work(
    'send-verification-email',
    handleSendVerificationEmail,
  )
}
