/**
 * One-off migration script — applies migration SQL directly via Neon HTTP.
 * Run with: node run-migration.mjs
 */
import { readFileSync } from 'node:fs'
import { neon } from '@neondatabase/serverless'
import dotenv from 'dotenv'

dotenv.config()

const sql = neon(process.env.DATABASE_URL)

// First ensure citext extension exists
console.log('Creating citext extension...')
try {
  await sql.query('CREATE EXTENSION IF NOT EXISTS citext')
  console.log('citext extension ready')
} catch (err) {
  console.error('citext extension failed:', err.message)
}

const migrationSql = readFileSync('./src/db/migrations/0000_broad_romulus.sql', 'utf-8')

// Parse out individual statements, handling comments
// The Drizzle separator is '--> statement-breakpoint'
// Also strip trailing comment-only blocks
const rawStatements = migrationSql
  .split('--> statement-breakpoint')
  .map((s) => {
    // Remove leading/trailing whitespace
    // Remove full-line SQL comments but keep the real SQL
    return s
      .split('\n')
      .filter((line) => !line.trim().startsWith('--'))
      .join('\n')
      .trim()
  })
  .filter((s) => s.length > 0)

console.log(`Applying ${rawStatements.length} statements...`)

let applied = 0
let skipped = 0
let failed = 0

for (const stmt of rawStatements) {
  if (!stmt.trim()) { continue }

  // Some entries may contain multiple SQL commands joined by newlines
  // (e.g., the last entry has the comment block + two stmts)
  // Split on semicolons to be safe
  const subStatements = stmt.split(';').map(s => s.trim()).filter(s => s.length > 0)

  for (const sub of subStatements) {
    const withSemi = sub + ';'
    try {
      await sql.query(withSemi)
      applied++
      process.stdout.write('.')
    } catch (err) {
      // Skip already-exists errors
      const skipCodes = ['42P07', '42710', '42P16', '42P04', '23505', '42P06', '42P11', '42701']
      if (err.code && skipCodes.includes(err.code)) {
        skipped++
        process.stdout.write('s')
      } else if (err.code === '42P01' || err.code === '42704') {
        // Table/type doesn't exist — likely a dependency issue, skip with warning
        failed++
        process.stdout.write('!')
        if (process.env.VERBOSE) {
          console.error(`\n  FAIL (${err.code}): ${withSemi.slice(0, 80)}`)
        }
      } else {
        failed++
        console.error(`\nFailed (${err.code}): ${err.message}`)
        console.error(`  SQL: ${withSemi.slice(0, 120)}`)
      }
    }
  }
}

console.log(`\nDone! Applied: ${applied}, Skipped (exists): ${skipped}, Failed: ${failed}`)
process.exit(0)
