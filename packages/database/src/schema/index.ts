import { sql } from 'drizzle-orm'
import { check, index, integer, pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core'

export const projects = pgTable(
  'projects',
  {
    id: uuid('id').primaryKey(),
    name: varchar('name', { length: 100 }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (table) => [
    check('projects_name_not_blank', sql`${table.name} ~ '[^[:space:]]'`),
    index('projects_recent_idx').on(table.createdAt.desc(), table.id.desc()),
  ],
)

export const tasks = pgTable(
  'tasks',
  {
    id: uuid('id').primaryKey(),
    projectId: uuid('project_id').references(() => projects.id),
    initialPosition: integer('initial_position'),
    title: varchar('title', { length: 160 }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    completedAt: timestamp('completed_at', { withTimezone: true }),
  },
  (table) => [
    check('tasks_title_not_blank', sql`${table.title} ~ '[^[:space:]]'`),
    check(
      'tasks_initial_project',
      sql`${table.initialPosition} IS NULL OR (${table.projectId} IS NOT NULL AND ${table.initialPosition} >= 0)`,
    ),
    index('tasks_project_idx').on(table.projectId, table.createdAt.desc(), table.id.desc()),
    index('tasks_recent_idx').on(table.createdAt.desc(), table.id.desc()),
  ],
)
