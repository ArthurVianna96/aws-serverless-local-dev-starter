import type { Connection } from '@starter/database'
import { projects } from '@starter/database/schema'
import { desc, eq } from 'drizzle-orm'
import type { ProjectRepository } from '../../application/projects.js'

export function createPostgresProjectRepository(db: Connection): ProjectRepository {
  return {
    async insert(project) {
      const rows = await db
        .insert(projects)
        .values(project)
        .onConflictDoNothing({ target: projects.id })
        .returning({ id: projects.id })

      return rows.length === 1
    },

    async findById(id) {
      const [project] = await db.select().from(projects).where(eq(projects.id, id))

      return project ?? null
    },

    async listRecent(limit) {
      return db.select().from(projects).orderBy(desc(projects.createdAt), desc(projects.id)).limit(limit)
    },
  }
}
