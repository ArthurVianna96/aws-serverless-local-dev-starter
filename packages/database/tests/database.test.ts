import { expect, it } from 'vitest'
import { readEnv } from '../src/env.js'
import { openScope } from '../src/index.js'
import { testDatabase } from '../src/testing.js'

it('exige uma única origem de credenciais do banco', () => {
  expect(() => readEnv({ NODE_ENV: 'production' })).toThrow()

  expect(() =>
    readEnv({
      DATABASE_URL: 'postgres://x',
      DATABASE_SECRET_ARN: 'arn:x',
    }),
  ).toThrow()
})

it.each(['db', 'localhost', 'db.example.test'])('aceita o host %s da DATABASE_URL', async (host) => {
  const scope = await openScope({ DATABASE_URL: `postgres://${host}/tasks` })
  await scope.close()
})

it('detecta um schema incompleto na verificação de prontidão', async ({ onTestFinished }) => {
  const { db, scope, close } = await testDatabase()
  onTestFinished(close)
  await scope.checkReady()
  await db.$client.query('ALTER TABLE projects RENAME TO unavailable')
  await expect(scope.checkReady()).rejects.toThrow()
})
