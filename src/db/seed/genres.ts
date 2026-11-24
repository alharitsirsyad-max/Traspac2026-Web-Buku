import 'dotenv/config'
import { sql } from 'drizzle-orm'
import { db } from '../index.js'
import { genres } from '../schema/master.js'

const GENRE_NAMES = [
  'Romansa',
  'Fantasi',
  'Fiksi Ilmiah',
  'Horor',
  'Misteri',
  'Thriller',
  'Petualangan',
  'Drama',
  'Komedi',
  'Slice of Life',
  'Sejarah',
  'Aksi',
  'Religi',
  'Keluarga',
  'Persahabatan',
  'Psikologi',
  'Distopia',
  'Fanfiksi',
  'Inspiratif',
  'Kriminal',
  'Supranatural',
  'Sekolah',
  'Militer',
  'Puisi & Prosa',
  'Lainnya',
] as const

async function seedGenres(): Promise<void> {
  console.warn('Seeding genres...')

  const rows = GENRE_NAMES.map((name) => ({ name }))

  await db
    .insert(genres)
    .values(rows)
    .onConflictDoNothing({ target: genres.name })

  // Verify count
  const result = await db.execute(sql`SELECT COUNT(*) AS count FROM genres`)
  const count = Number((result.rows[0] as { count: string }).count)

  console.warn(`✓ Genres seeded. Total genres in DB: ${count}`)
}

seedGenres().catch((err) => {
  console.error('Failed to seed genres:', err)
  process.exit(1)
})
