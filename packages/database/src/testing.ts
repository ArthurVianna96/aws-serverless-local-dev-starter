import { randomUUID } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import pg from 'pg'
import { readEnv } from './env.js'
import { databaseScope, openDatabase } from './index.js'

// Cada suíte usa um schema próprio. Nunca usa a DATABASE_URL da aplicação.
export async function testDatabase() {
  const url = new URL(
    process.env.TEST_DATABASE_URL ?? 'postgresql://starter:local_dev_only@127.0.0.1:5439/tasks',
  )
  const schema = `test_${randomUUID().replaceAll('-', '')}`
  const admin = new pg.Client({ connectionString: url.href })
  await admin.connect()

  try {
    await admin.query(`CREATE SCHEMA "${schema}"`)
  } catch (error) {
    await admin.end()

    throw error
  }

  url.searchParams.set('options', `-c search_path=${schema}`)
  const db = await openDatabase(readEnv({ NODE_ENV: 'test', DATABASE_URL: url.href }))

  const scope = databaseScope(db)

  async function close() {
    try {
      await scope.close()
      await admin.query(`DROP SCHEMA "${schema}" CASCADE`)
    } finally {
      await admin.end()
    }
  }

  try {
    const result = await db.$client.query('select current_schema() as name')

    if (result.rows[0]?.name !== schema) {
      throw new Error('Schema de teste não isolado.')
    }

    await migrate(db, {
      migrationsFolder: fileURLToPath(new URL('../drizzle', import.meta.url)),
      migrationsSchema: schema,
    })

    return { db, scope, url: url.href, close }
  } catch (error) {
    await close()

    throw error
  }
}
