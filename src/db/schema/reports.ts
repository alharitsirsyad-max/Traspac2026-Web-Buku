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
export const reportTargetEnum = pgEnum('report_target', ['story', 'message'])
export const reportStatusEnum = pgEnum('report_status', ['waiting', 'processing', 'done'])

// ---------------------------------------------------------------------------
// reports
// ---------------------------------------------------------------------------
export const reports = pgTable('reports', {
  id: uuid('id').primaryKey().defaultRandom(),
  reporterId: uuid('reporter_id')
    .notNull()
    .references(() => users.id, { onDelete: 'restrict' }),
  targetType: reportTargetEnum('target_type').notNull(),
  targetId: uuid('target_id').notNull(),
  reasons: text('reasons').array().notNull(),
  note: text('note'),
  status: reportStatusEnum('status').notNull().default('waiting'),
  handledBy: uuid('handled_by').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export const reportsRelations = relations(reports, ({ one, many }) => ({
  reporter: one(users, {
    fields: [reports.reporterId],
    references: [users.id],
    relationName: 'reports_filed',
  }),
  handler: one(users, {
    fields: [reports.handledBy],
    references: [users.id],
    relationName: 'reports_handled',
  }),
  statusHistory: many(reportStatusHistory),
}))

// ---------------------------------------------------------------------------
// report_status_history
// ---------------------------------------------------------------------------
export const reportStatusHistory = pgTable('report_status_history', {
  id: uuid('id').primaryKey().defaultRandom(),
  reportId: uuid('report_id')
    .notNull()
    .references(() => reports.id, { onDelete: 'cascade' }),
  fromStatus: reportStatusEnum('from_status').notNull(),
  toStatus: reportStatusEnum('to_status').notNull(),
  adminId: uuid('admin_id')
    .notNull()
    .references(() => users.id, { onDelete: 'restrict' }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const reportStatusHistoryRelations = relations(reportStatusHistory, ({ one }) => ({
  report: one(reports, {
    fields: [reportStatusHistory.reportId],
    references: [reports.id],
  }),
  admin: one(users, {
    fields: [reportStatusHistory.adminId],
    references: [users.id],
  }),
}))
