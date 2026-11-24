import { integer, pgTable, serial, text } from 'drizzle-orm/pg-core'

// ---------------------------------------------------------------------------
// genres
// ---------------------------------------------------------------------------
export const genres = pgTable('genres', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
})

// ---------------------------------------------------------------------------
// age_ratings
// ---------------------------------------------------------------------------
export const ageRatings = pgTable('age_ratings', {
  id: serial('id').primaryKey(),
  label: text('label').notNull().unique(),
  sortOrder: integer('sort_order').notNull(),
})
