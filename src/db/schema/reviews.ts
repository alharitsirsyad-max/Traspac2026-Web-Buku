import { relations } from 'drizzle-orm'
import {
  AnyPgColumn,
  boolean,
  integer,
  pgEnum,
  pgTable,
  smallint,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core'
import { users } from './users.js'
import { stories } from './stories.js'

// ---------------------------------------------------------------------------
// Enums
// ---------------------------------------------------------------------------
export const messageStatusEnum = pgEnum('message_status', ['active', 'removed'])

// ---------------------------------------------------------------------------
// reviews
// ---------------------------------------------------------------------------
export const reviews = pgTable(
  'reviews',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    storyId: uuid('story_id')
      .notNull()
      .references(() => stories.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    rating: smallint('rating').notNull(),
    isAnonymous: boolean('is_anonymous').notNull(),
    anonNumber: integer('anon_number'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique('reviews_story_user_unique').on(t.storyId, t.userId)],
)

// Note: partial unique index reviews_anon_unique(story_id, anon_number)
// WHERE anon_number IS NOT NULL must be added manually in the migration SQL (task 3.3)

export const reviewsRelations = relations(reviews, ({ one }) => ({
  story: one(stories, {
    fields: [reviews.storyId],
    references: [stories.id],
  }),
  user: one(users, {
    fields: [reviews.userId],
    references: [users.id],
  }),
}))

// ---------------------------------------------------------------------------
// messages
// ---------------------------------------------------------------------------
export const messages = pgTable('messages', {
  id: uuid('id').primaryKey().defaultRandom(),
  storyId: uuid('story_id')
    .notNull()
    .references(() => stories.id, { onDelete: 'cascade' }),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  // Self-referential FK: parent message. Drizzle requires a lazy ref for self-refs.
  // The FK constraint is generated correctly by drizzle-kit from the relations definition.
  parentId: uuid('parent_id').references((): AnyPgColumn => messages.id, {
    onDelete: 'set null',
  }),
  body: text('body').notNull(),
  isAnonymous: boolean('is_anonymous').notNull(),
  readByAuthorAt: timestamp('read_by_author_at', { withTimezone: true }),
  status: messageStatusEnum('status').notNull().default('active'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const messagesRelations = relations(messages, ({ one, many }) => ({
  story: one(stories, {
    fields: [messages.storyId],
    references: [stories.id],
  }),
  user: one(users, {
    fields: [messages.userId],
    references: [users.id],
  }),
  parent: one(messages, {
    fields: [messages.parentId],
    references: [messages.id],
    relationName: 'message_replies',
  }),
  replies: many(messages, {
    relationName: 'message_replies',
  }),
}))
