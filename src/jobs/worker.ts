/**
 * pg-boss worker — starts the job queue and registers all job handlers.
 *
 * Call createBoss() once at server startup (in server.ts).
 * Pass the returned PgBoss instance to buildApp() so auth routes can enqueue jobs.
 */

import { PgBoss } from 'pg-boss'
import { config } from '../config/env.js'
import { handleSendVerificationEmail } from './send-verification-email.js'
import { cleanupExpiredHandler } from './cleanup-expired.js'

export async function createBoss(): Promise<PgBoss> {
  const boss = new PgBoss(config.DATABASE_URL)

  boss.on('error', (err: unknown) => console.error('[pg-boss] error:', err))

  await boss.start()

  // Create queues explicitly before registering workers
  await boss.createQueue('send-verification-email')
  await boss.work('send-verification-email', handleSendVerificationEmail)

  // Create queue explicitly before scheduling (schedule requires queue to exist in DB)
  await boss.createQueue('cleanup-expired')
  await boss.work('cleanup-expired', cleanupExpiredHandler)
  await boss.schedule('cleanup-expired', '0 2 * * *')

  return boss
}
