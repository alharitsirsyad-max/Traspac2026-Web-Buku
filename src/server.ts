/**
 * Entry point for the Buku Backend server.
 *
 * Responsibilities:
 * - Build and start the Fastify HTTP server
 * - Start the pg-boss background job worker (stub — implemented in later tasks)
 *
 * Business logic lives in src/modules/*, not here.
 * Configuration is loaded from src/config/env.ts.
 *
 * Requirements: 23.1, 23.2
 */

import 'dotenv/config'
import { buildApp } from './app.js'
import { createBoss } from './jobs/worker.js'

const PORT = Number(process.env['PORT']) || 3000
const HOST = '0.0.0.0'

async function main() {
  const boss = await createBoss()
  const app = buildApp({ boss })

  // ---------------------------------------------------------------------------
  // Graceful shutdown
  // ---------------------------------------------------------------------------
  const shutdown = async (signal: string) => {
    app.log.info({ signal }, 'Shutting down server…')
    await app.close()
    await boss.stop()
    process.exit(0)
  }

  process.on('SIGTERM', () => void shutdown('SIGTERM'))
  process.on('SIGINT', () => void shutdown('SIGINT'))

  // ---------------------------------------------------------------------------
  // Start listening
  // ---------------------------------------------------------------------------
  try {
    await app.listen({ port: PORT, host: HOST })
    app.log.info({ port: PORT, host: HOST }, `Server listening`)
  } catch (err) {
    app.log.error(err, 'Failed to start server')
    process.exit(1)
  }
}

void main()
