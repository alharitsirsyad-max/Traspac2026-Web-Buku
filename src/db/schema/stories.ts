import { relations } from 'drizzle-orm'
import {
  boolean,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'
import { users } from './users.js'
import { ageRatings, genres } from './master.js'

// ---------------------------------------------------------------------------
// Enums
// ---------------------------------------------------------------------------
export const storyStatusEnum = pgEnum('story_status', ['active', 'hidden', 'removed'])

// ---------------------------------------------------------------------------
// stories
// ---------------------------------------------------------------------------
export const stories = pgTable('stories', {
  id: uuid('id').primaryKey().defaultRandom(),
  publicId: text('public_id').notNull().unique(),
  authorId: uuid('author_id')
    .notNull()
    .references(() => users.id, { onDelete: 'restrict' }),
  title: text('title').notNull(),
  isAnonymous: boolean('is_anonymous').notNull(),
  ageRatingId: integer('age_rating_id')
    .notNull()
    .references(() => ageRatings.id, { onDelete: 'restrict' }),
  pdfKey: text('pdf_key').notNull(),
  pdfSize: integer('pdf_size').notNull(),
  status: storyStatusEnum('status').notNull().default('active'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const storiesRelations = relations(stories, ({ one, many }) => ({
  author: one(users, {
    fields: [stories.authorId],
    references: [users.id],
  }),
  ageRating: one(ageRatings, {
    fields: [stories.ageRatingId],
    references: [ageRatings.id],
  }),
  stats: one(storyStats, {
    fields: [stories.id],
    references: [storyStats.storyId],
  }),
  views: many(storyViews),
  storyGenres: many(storyGenres),
}))

// ---------------------------------------------------------------------------
// story_stats
// ---------------------------------------------------------------------------
export const storyStats = pgTable('story_stats', {
  storyId: uuid('story_id')
    .primaryKey()
    .references(() => stories.id, { onDelete: 'cascade' }),
  viewCount: integer('view_count').notNull().default(0),
  ratingSum: integer('rating_sum').notNull().default(0),
  ratingCount: integer('rating_count').notNull().default(0),
  messageCount: integer('message_count').notNull().default(0),
})

export const storyStatsRelations = relations(storyStats, ({ one }) => ({
  story: one(stories, {
    fields: [storyStats.storyId],
    references: [stories.id],
  }),
}))

// ---------------------------------------------------------------------------
// story_views
// ---------------------------------------------------------------------------
export const storyViews = pgTable(
  'story_views',
  {
    storyId: uuid('story_id')
      .notNull()
      .references(() => stories.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    firstViewedAt: timestamp('first_viewed_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.storyId, t.userId] })],
)

export const storyViewsRelations = relations(storyViews, ({ one }) => ({
  story: one(stories, {
    fields: [storyViews.storyId],
    references: [stories.id],
  }),
  user: one(users, {
    fields: [storyViews.userId],
    references: [users.id],
  }),
}))

// ---------------------------------------------------------------------------
// story_genres
// ---------------------------------------------------------------------------
export const storyGenres = pgTable(
  'story_genres',
  {
    storyId: uuid('story_id')
      .notNull()
      .references(() => stories.id, { onDelete: 'cascade' }),
    genreId: integer('genre_id')
      .notNull()
      .references(() => genres.id, { onDelete: 'restrict' }),
  },
  (t) => [primaryKey({ columns: [t.storyId, t.genreId] })],
)

export const storyGenresRelations = relations(storyGenres, ({ one }) => ({
  story: one(stories, {
    fields: [storyGenres.storyId],
    references: [stories.id],
  }),
  genre: one(genres, {
    fields: [storyGenres.genreId],
    references: [genres.id],
  }),
}))
