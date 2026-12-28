import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { testDatabase } from '@starter/database/testing'

const fixture = (name) => JSON.parse(readFileSync(`infra/aws/events/${name}.json`, 'utf8'))

const { url, close } = await testDatabase()

try {
  delete process.env.DATABASE_SECRET_ARN
  Object.assign(process.env, { NODE_ENV: 'test', DATABASE_URL: url, LOG_LEVEL: 'silent' })

  const api = await import('../dist/api.cjs')
  const worker = await import('../dist/worker.cjs')
  const context = { awsRequestId: 'smoke' }

  for (const name of ['http', 'project']) {
    const event = fixture(name)
    const created = await api.handler(event, context)
    assert.equal(created.statusCode, 201)
    assert.equal(JSON.parse(created.body).id, JSON.parse(event.body).id)
    assert.equal((await api.handler(event, context)).statusCode, 200)
  }

  const project = JSON.parse(fixture('project').body)
  const [record] = fixture('sqs-eventbridge').Records
  const event = JSON.parse(record.body)
  event.detail.data.projectId = project.id
  const batch = { Records: [...fixture('sqs').Records, { ...record, body: JSON.stringify(event) }] }
  assert.deepEqual(await worker.handler(batch), { batchItemFailures: [] })
  assert.deepEqual(await worker.handler(batch), { batchItemFailures: [] })
  const list = fixture('http')
  list.requestContext.http.method = 'GET'
  list.routeKey = list.requestContext.routeKey = 'GET /tasks'
  delete list.body
  const response = await api.handler(list, context)
  assert.equal(response.statusCode, 200)
  const { items } = JSON.parse(response.body)
  assert.equal(items.length, project.tasks.length + batch.Records.length + 1)

  const linked = items.filter((task) => task.projectId === project.id).map((task) => task.id)

  assert.deepEqual(linked.sort(), [...project.tasks.map((task) => task.id), event.detail.data.id].sort())

  console.log('PASS Lambdas HTTP e SQS com tarefas e projetos no mesmo PostgreSQL')
} finally {
  await close()
}
