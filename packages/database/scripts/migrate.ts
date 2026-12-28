import { fileURLToPath } from 'node:url'
import { drizzle } from 'drizzle-orm/node-postgres'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { readEnv } from '../src/env.js'
import { openPool } from '../src/pool.js'

const pool = await openPool(readEnv())

try {
  await migrate(drizzle(pool), {
    migrationsFolder: fileURLToPath(new URL('../drizzle', import.meta.url)),
  })
  console.log('Banco atualizado.')
} finally {
  await pool.end()
}
