import { randomUUID } from 'node:crypto'
import { testDatabase } from '@starter/database/testing'
import { createTaskService } from '@starter/features/tasks'
import { expect, it, vi } from 'vitest'
import { buildApp } from '../apps/api/src/app.js'
import { readEnv } from '../apps/api/src/config/env.js'
import { taskConsumer } from '../apps/workers/src/tasks/consumer.js'

it('a criação via SQS torna a tarefa acessível pelo Fastify sem duplicação', async ({
  onTestFinished,
}) => {
  const env = readEnv({ NODE_ENV: 'test', LOG_LEVEL: 'silent' })
  const { scope, close } = await testDatabase()
  onTestFinished(close)
  const api = buildApp(scope, env)

  onTestFinished(() => api.close())

  const consume = taskConsumer(scope.create(createTaskService))

  const data = { id: randomUUID(), title: 'Analisar revisão' }
  const body = JSON.stringify({ type: 'TaskRequested.v1', data })
  const result = await consume({
    Records: [
      { messageId: 'one', body },
      { messageId: 'two', body },
    ],
  })
  expect(result.batchItemFailures).toEqual([])
  const replay = await api.inject({ method: 'POST', url: '/tasks', payload: data })
  expect(replay.statusCode).toBe(200)
  expect((await api.inject('/tasks')).json().items).toEqual([replay.json()])
})

it('lê pelo GET a tarefa que chegou do EventBridge pela SQS', async ({ onTestFinished }) => {
  const env = readEnv({ NODE_ENV: 'test', LOG_LEVEL: 'silent' })
  const { scope, close } = await testDatabase()
  onTestFinished(close)
  const api = buildApp(scope, env)

  onTestFinished(() => api.close())

  const report = vi.fn()
  const consume = taskConsumer(scope.create(createTaskService), report)

  const data = { id: randomUUID(), title: 'Conferir a entrega' }
  const event = {
    version: '0',
    id: randomUUID(),
    source: 'starter.tasks',
    'detail-type': 'TaskRequested.v1',
    detail: { type: 'TaskRequested.v1', data },
  }
  const body = JSON.stringify(event)
  const result = await consume({
    Records: [
      { messageId: 'original', body },
      { messageId: 'replay', body: JSON.stringify({ ...event, id: randomUUID() }) },
      { messageId: 'source', body: JSON.stringify({ ...event, source: 'other.tasks' }) },
      { messageId: 'type', body: JSON.stringify({ ...event, 'detail-type': 'TaskCancelled.v1' }) },
      { messageId: 'detail', body: JSON.stringify({ ...event, detail: data }) },
    ],
  })
  expect(result.batchItemFailures).toEqual([
    { itemIdentifier: 'source' },
    { itemIdentifier: 'type' },
    { itemIdentifier: 'detail' },
  ])

  expect(report.mock.calls.map(([messageId]) => messageId)).toEqual(['source', 'type', 'detail'])

  const read = await api.inject(`/tasks/${data.id}`)
  expect(read.statusCode).toBe(200)
  expect(read.json()).toMatchObject(data)
  expect((await api.inject('/tasks')).json().items).toEqual([read.json()])
})
