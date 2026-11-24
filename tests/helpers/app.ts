/**
 * Test helper — creates a Fastify app instance for integration tests.
 * No pg-boss boss provided, so auth routes are skipped (most tests don't need them).
 */

import { buildApp } from '../../src/app.js'

export function createTestApp() {
  return buildApp()
}
