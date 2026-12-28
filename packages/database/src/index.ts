import { sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/node-postgres'
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core'
import { readEnv } from './env.js'
import { openPool } from './pool.js'

export async function openDatabase(env = readEnv()) {
  return drizzle(await openPool(env))
}

type Database = Awaited<ReturnType<typeof openDatabase>>

// O pool e uma transação do Drizzle oferecem as mesmas operações aos repositórios.
export type Connection = PgDatabase<PgQueryResultHKT>

export function databaseScope(db: Database) {
  return {
    create: <T>(factory: (connection: Connection) => T) => factory(db),
    async checkReady() {
      await db.execute(
        sql`select project_id, initial_position from tasks join projects on tasks.project_id = projects.id limit 0`,
      )
    },
    close: () => db.$client.end(),
  }
}

export type ServiceScope = ReturnType<typeof databaseScope>

export async function openScope(input: NodeJS.ProcessEnv = process.env) {
  return databaseScope(await openDatabase(readEnv(input)))
}
