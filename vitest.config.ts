import { defineConfig } from 'vitest/config'
import { loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    test: {
      // Inject all .env vars into process.env for integration tests (e.g., DATABASE_URL)
      env,

      // Run tests sequentially to avoid DB conflicts in integration tests
      pool: 'forks',
      poolOptions: {
        forks: {
          singleFork: true,
        },
      },

      // Environment
      environment: 'node',

      // Global test setup (optional — add setup file if needed)
      // setupFiles: ['tests/helpers/setup.ts'],

      // Coverage configuration
      coverage: {
        provider: 'v8',
        reporter: ['text', 'json', 'html'],
        include: ['src/**/*.ts'],
        exclude: [
          'src/server.ts',          // entry point, not unit-testable in isolation
          'src/db/migrations/**',   // generated files
          'src/db/seed/**',         // seed scripts
          'src/**/*.d.ts',
        ],
        thresholds: {
          statements: 80,
          branches: 80,
          functions: 80,
          lines: 80,
        },
      },

      // Timeout for integration tests that hit DB
      testTimeout: 60000,

      // Glob patterns
      include: ['tests/**/*.test.ts', 'src/**/*.test.ts'],
      exclude: ['node_modules', 'dist'],
    },
  }
})
