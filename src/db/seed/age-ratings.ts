import 'dotenv/config'
import { sql } from 'drizzle-orm'
import { db } from '../index.js'
import { ageRatings } from '../schema/master.js'

interface AgeRatingRow {
  readonly label: string
  readonly sortOrder: number
}

const AGE_RATING_ROWS: readonly AgeRatingRow[] = [
  { label: 'Semua Umur', sortOrder: 1 },
  { label: '13+', sortOrder: 2 },
  { label: '17+', sortOrder: 3 },
  { label: '21+', sortOrder: 4 },
] as const

async function seedAgeRatings(): Promise<void> {
  console.warn('Seeding age ratings...')

  await db
    .insert(ageRatings)
    .values(AGE_RATING_ROWS.map((r) => ({ label: r.label, sortOrder: r.sortOrder })))
    .onConflictDoNothing({ target: ageRatings.label })

  // Verify count
  const result = await db.execute(sql`SELECT COUNT(*) AS count FROM age_ratings`)
  const count = Number((result.rows[0] as { count: string }).count)

  console.warn(`✓ Age ratings seeded. Total age ratings in DB: ${count}`)
}

seedAgeRatings().catch((err) => {
  console.error('Failed to seed age ratings:', err)
  process.exit(1)
})
