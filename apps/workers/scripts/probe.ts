import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { DeleteMessageCommand, ReceiveMessageCommand } from '@aws-sdk/client-sqs'
import { localClients, queueUrl } from '../src/clients.js'
import { taskEnvelopeSchema, taskType } from '../src/tasks/eventbridge.js'
import { publish } from './events.js'

const { events, sqs } = localClients()
const QueueUrl = await queueUrl(sqs)
const task = { id: randomUUID(), title: 'Verificar roteamento' }
const wrongType = await publish(events, task, 'TaskCancelled.v1')
const wrongSource = await publish(events, task, taskType, 'other.tasks')
const accepted = await publish(events, task)
const markers = [accepted, wrongType, wrongSource, task.id]
console.log('PutEvents', { accepted, wrongType, wrongSource, taskId: task.id })

const started = Date.now()
let received = false

while (Date.now() - started < 20_000) {
  const { Messages } = await sqs.send(
    new ReceiveMessageCommand({ QueueUrl, WaitTimeSeconds: 1, MaxNumberOfMessages: 10 }),
  )

  for (const message of Messages ?? []) {
    // Deixe mensagens de outras execuções, inclusive as malformadas, para o worker.
    if (!message.Body || !markers.some((id) => message.Body?.includes(id))) {
      continue
    }

    const event = JSON.parse(message.Body)
    assert.equal(event.id, accepted, 'A regra encaminhou um evento indevido.')
    const envelope = taskEnvelopeSchema.parse(event)
    assert.deepEqual(envelope.detail.data, task)
    assert.ok(message.ReceiptHandle)
    await sqs.send(new DeleteMessageCommand({ QueueUrl, ReceiptHandle: message.ReceiptHandle }))
    console.log('ReceiveMessage', message.MessageId, event.id, task.id)
    received = true
  }

  if (received && Date.now() - started >= 4000) {
    break
  }
}

assert.ok(received, 'PutEvents aceito sem entrega correspondente em 20 s.')
console.log('PASS EventBridge -> SQS')
