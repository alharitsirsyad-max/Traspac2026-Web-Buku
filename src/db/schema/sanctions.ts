import { relations } from 'drizzle-orm'
import {
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'
import { users } from './users.js'

// ---------------------------------------------------------------------------
// Enums
// ---------------------------------------------------------------------------
export const sanctionTypeEnum = pgEnum('sanction_type', ['temporary', 'permanent'])

// ---------------------------------------------------------------------------
// user_sanctions
// ---------------------------------------------------------------------------
export const userSanctions = pgTable('user_sanctions', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  adminId: uuid('admin_id')
    .notNull()
    .references(() => users.id, { onDelete: 'restrict' }),
  type: sanctionTypeEnum('type').notNull(),
  reason: text('reason').notNull(),
  notifiedAt: timestamp('notified_at', { withTimezone: true }).notNull().defaultNow(),
  effectiveAt: timestamp('effective_at', { withTimezone: true }).notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }),
  revokedAt: timestamp('revoked_at', { withTimezone: true }),
})

export const userSanctionsRelations = relations(userSanctions, ({ one }) => ({
  user: one(users, {
    fields: [userSanctions.userId],
    references: [users.id],
    relationName: 'sanctions_received',
  }),
  admin: one(users, {
    fields: [userSanctions.adminId],
    references: [users.id],
    relationName: 'sanctions_issued',
  }),
}))
