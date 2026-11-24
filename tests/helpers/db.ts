/**
 * Test helper — DB reset and seed utilities for integration tests.
 */

import { sql } from 'drizzle-orm'
import { db } from '../../src/db/index.js'
import { genres } from '../../src/db/schema/master.js'
import { ageRatings } from '../../src/db/schema/master.js'

// ---------------------------------------------------------------------------
// resetDb — truncate all tables in FK-safe order (children before parents)
// ---------------------------------------------------------------------------
export async function resetDb(): Promise<void> {
  // Retry once on failure — Neon serverless connections can drop between property runs
  try {
    await db.execute(sql`
      TRUNCATE TABLE
        notifications,
        report_status_history,
        reports,
        user_sanctions,
        messages,
        reviews,
        story_views,
        story_genres,
        story_stats,
        stories,
        email_verification_tokens,
        sessions,
        users,
        genres,
        age_ratings
      CASCADE
    `)
  } catch {
    // Wait briefly then retry — transient connection loss from Neon cold start
    await new Promise((r) => setTimeout(r, 500))
    await db.execute(sql`
      TRUNCATE TABLE
        notifications,
        report_status_history,
        reports,
        user_sanctions,
        messages,
        reviews,
        story_views,
        story_genres,
        story_stats,
        stories,
        email_verification_tokens,
        sessions,
        users,
        genres,
        age_ratings
      CASCADE
    `)
  }
}

// ---------------------------------------------------------------------------
// seedTestData — seed genres, age ratings, and one admin user
// ---------------------------------------------------------------------------

const GENRE_NAMES = [
  'Romansa', 'Fantasi', 'Fiksi Ilmiah', 'Horor', 'Misteri',
  'Thriller', 'Petualangan', 'Drama', 'Komedi', 'Slice of Life',
  'Sejarah', 'Aksi', 'Religi', 'Keluarga', 'Persahabatan',
  'Psikologi', 'Distopia', 'Fanfiksi', 'Inspiratif', 'Kriminal',
  'Supranatural', 'Sekolah', 'Militer', 'Puisi & Prosa', 'Lainnya',
] as const

const AGE_RATING_ROWS = [
  { label: 'Semua Umur', sortOrder: 1 },
  { label: '13+', sortOrder: 2 },
  { label: '17+', sortOrder: 3 },
  { label: '21+', sortOrder: 4 },
] as const

export async function seedTestData(): Promise<void> {
  // Seed genres
  await db
    .insert(genres)
    .values(GENRE_NAMES.map((name) => ({ name })))
    .onConflictDoNothing({ target: genres.name })

  // Seed age ratings
  await db
    .insert(ageRatings)
    .values(AGE_RATING_ROWS.map((r) => ({ label: r.label, sortOrder: r.sortOrder })))
    .onConflictDoNothing({ target: ageRatings.label })
}
