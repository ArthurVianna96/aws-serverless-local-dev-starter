import type { Connection } from '@starter/database'
import { tasks } from '@starter/database/schema'
import { and, desc, eq, getTableColumns, isNotNull, sql } from 'drizzle-orm'
import type { TaskRepository } from '../../application/tasks.js'
import { UnknownTaskProject } from '../../domain/task.js'

const { initialPosition: _position, ...columns } = getTableColumns(tasks)

export function createPostgresTaskRepository(db: Connection): TaskRepository {
  return {
    async insert(task, initialPosition) {
      try {
        const inserted = await db
          .insert(tasks)
          .values({ ...task, initialPosition })
          .onConflictDoNothing({ target: tasks.id })
          .returning({ id: tasks.id })

        return inserted.length === 1
      } catch (error) {
        if (
          error instanceof Error &&
          error.cause instanceof Error &&
          'code' in error.cause &&
          error.cause.code === '23503' &&
          'constraint' in error.cause &&
          error.cause.constraint === 'tasks_project_id_projects_id_fk'
        ) {
          throw new UnknownTaskProject('Projeto não encontrado.')
        }

        throw error
      }
    },

    async findById(id) {
      const [row] = await db.select(columns).from(tasks).where(eq(tasks.id, id))

      return row ?? null
    },

    async listInitial(projectId) {
      return db
        .select(columns)
        .from(tasks)
        .where(and(eq(tasks.projectId, projectId), isNotNull(tasks.initialPosition)))
        .orderBy(tasks.initialPosition)
    },

    async listRecent(limit, projectId) {
      return db
        .select(columns)
        .from(tasks)
        .where(projectId ? eq(tasks.projectId, projectId) : undefined)
        .orderBy(desc(tasks.createdAt), desc(tasks.id))
        .limit(limit)
    },

    async markCompleted(id, completedAt) {
      // A primeira conclusão vence, mesmo se duas requisições disputarem a mesma linha.
      const [row] = await db
        .update(tasks)
        .set({
          completedAt: sql`coalesce(${tasks.completedAt}, ${sql.param(completedAt, tasks.completedAt)})`,
        })
        .where(eq(tasks.id, id))
        .returning(columns)

      return row ?? null
    },
  }
}
