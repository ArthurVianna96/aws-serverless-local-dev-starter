import { randomUUID } from 'node:crypto'
import { testDatabase } from '@starter/database/testing'
import { expect, it, vi } from 'vitest'
import { buildApp } from '../src/app.js'
import { readEnv } from '../src/config/env.js'
import openapi from '../src/http/openapi.js'

const env = readEnv({ NODE_ENV: 'test', LOG_LEVEL: 'silent' })

it('cria, repete, detecta conflito, conclui e lista via HTTP', async ({ onTestFinished }) => {
  const { scope, close } = await testDatabase()
  onTestFinished(close)
  const app = buildApp(scope, env)

  onTestFinished(() => app.close())

  const id = randomUUID()
  const url = `/tasks/${id}`

  const create = (title: string) => app.inject({ method: 'POST', url: '/tasks', payload: { id, title } })

  expect((await app.inject(url)).statusCode).toBe(404)
  const invalid = await create('  ')
  expect(invalid.statusCode).toBe(400)
  expect(invalid.json()).toMatchObject({
    code: 'INVALID_REQUEST',
    requestId: invalid.headers['x-request-id'],
  })
  expect((await create('Revisar')).statusCode).toBe(201)
  expect((await create(' Revisar ')).statusCode).toBe(200)
  expect((await create('Outro')).statusCode).toBe(409)
  const done = await app.inject({ method: 'POST', url: `${url}/complete` })
  expect(done.json().completedAt).toBeTruthy()
  expect((await app.inject('/tasks')).json()).toEqual({ items: [done.json()] })
  expect((await app.inject(url)).json()).toEqual(done.json())
  expect(done.headers['x-request-id']).toBeTruthy()
  const missing = await app.inject('/docs/json')
  expect(missing.statusCode).toBe(404)
  expect(missing.json().code).toBe('ROUTE_NOT_FOUND')
})

it('publica documentação no servidor de desenvolvimento e reporta indisponibilidade', async ({
  onTestFinished,
}) => {
  const { scope, close } = await testDatabase()
  onTestFinished(close)
  const checkReady = vi.fn(scope.checkReady)
  const app = buildApp({ ...scope, checkReady }, env, openapi)

  onTestFinished(() => app.close())

  expect((await app.inject('/health/live')).statusCode).toBe(200)
  expect((await app.inject('/health/ready')).statusCode).toBe(200)
  checkReady.mockRejectedValueOnce(new Error('Serviço indisponível'))
  expect((await app.inject('/health/ready')).statusCode).toBe(503)
  const spec = await app.inject('/docs/json')
  expect(spec.statusCode).toBe(200)
  const { paths } = spec.json()
  expect(paths['/health/ready'].get).toBeDefined()
  expect(paths['/tasks'].post).toBeDefined()
  expect(paths['/projects'].post).toBeDefined()
})
