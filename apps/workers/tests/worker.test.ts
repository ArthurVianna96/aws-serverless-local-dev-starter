import { randomUUID } from 'node:crypto'
import { testDatabase } from '@starter/database/testing'
import { createTaskService } from '@starter/features/tasks'
import { expect, it, vi } from 'vitest'
import { processBatch } from '../src/batch.js'
import { taskConsumer } from '../src/tasks/consumer.js'

function message(id: string) {
  const data = { id: randomUUID(), title: 'Revisar proposta' }

  return {
    MessageId: id,
    ReceiptHandle: `receipt-${id}`,
    Body: JSON.stringify({
      id: randomUUID(),
      source: 'starter.tasks',
      'detail-type': 'TaskRequested.v1',
      detail: { type: 'TaskRequested.v1', data },
    }),
  }
}

it('só apaga sucessos e usa o novo recibo após falha transitória no banco', async ({
  onTestFinished,
}) => {
  const { scope, close } = await testDatabase()
  onTestFinished(close)

  const tasks = scope.create(createTaskService)
  vi.spyOn(tasks, 'create').mockRejectedValueOnce(new Error('Conexão interrompida'))
  const report = vi.fn()
  const consume = taskConsumer(tasks, report)
  const remove = vi.fn().mockResolvedValue(undefined)
  const retry = message('retry')
  const ok = message('ok')
  const invalid = { ...message('invalid'), Body: '{' }

  await processBatch([retry, invalid, ok], consume, remove)
  expect(remove.mock.calls).toEqual([['receipt-ok']])
  expect(report.mock.calls).toEqual([
    ['retry', 'Error'],
    ['invalid', 'SyntaxError'],
  ])
  expect(await tasks.list()).toHaveLength(1)

  await processBatch(
    [
      { ...retry, ReceiptHandle: 'new-receipt' },
      { ...ok, ReceiptHandle: 'duplicate' },
    ],
    consume,
    remove,
  )
  expect(remove.mock.calls).toEqual([['receipt-ok'], ['new-receipt'], ['duplicate']])
  expect(await tasks.list()).toHaveLength(2)
})

it('não confirma nenhuma mensagem se o consumidor interromper o lote', async () => {
  const failure = new Error('Lote interrompido')
  const consume = vi.fn().mockRejectedValue(failure)
  const remove = vi.fn()
  await expect(processBatch([message('a'), message('b')], consume, remove)).rejects.toBe(failure)
  expect(remove).not.toHaveBeenCalled()
})

it('não perde as outras confirmações quando um recibo expira', async ({ onTestFinished }) => {
  const { scope, close } = await testDatabase()
  onTestFinished(close)
  const consume = taskConsumer(scope.create(createTaskService), vi.fn())
  const remove = vi.fn().mockRejectedValueOnce(new Error('Recibo expirado')).mockResolvedValue(undefined)
  await expect(processBatch([message('a'), message('b')], consume, remove)).rejects.toThrow(
    'Recibo expirado',
  )
  expect(remove.mock.calls).toEqual([['receipt-a'], ['receipt-b']])
})

it('reentrega via SQS preserva a conclusão e retorna somente as falhas do lote', async ({
  onTestFinished,
}) => {
  const { scope, close } = await testDatabase()
  onTestFinished(close)
  const tasks = scope.create(createTaskService)
  const data = { id: randomUUID(), title: 'Revisar' }
  await tasks.create(data)
  const done = await tasks.complete(data.id)
  const report = vi.fn()
  const consume = taskConsumer(tasks, report)
  const body = JSON.stringify({ type: 'TaskRequested.v1', data })
  const result = await consume({
    Records: [
      { messageId: 'a', body },
      { messageId: 'b', body: '{' },
      { messageId: 'c', body: body.replace('v1', 'v2') },
      { messageId: 'd', body: body.replace(data.id, randomUUID()) },
    ],
  })
  expect(result.batchItemFailures).toEqual([{ itemIdentifier: 'b' }, { itemIdentifier: 'c' }])
  expect(report).toHaveBeenCalledTimes(2)
  expect(await tasks.get(data.id)).toEqual(done)
  expect(await tasks.list()).toHaveLength(2)
})
