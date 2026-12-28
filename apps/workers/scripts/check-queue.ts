import assert from 'node:assert/strict'
import { setTimeout as sleep } from 'node:timers/promises'
import { GetQueueAttributesCommand, ReceiveMessageCommand } from '@aws-sdk/client-sqs'
import { deadLetterQueueName, localClients, queueUrl } from '../src/clients.js'
import { taskEnvelopeSchema } from '../src/tasks/eventbridge.js'

const { sqs } = localClients()

async function waitForQueue(state: string | undefined, eventId: string | undefined) {
  const QueueUrl = await queueUrl(sqs, state === 'dlq' ? deadLetterQueueName : undefined)
  const deadline = Date.now() + 60_000

  while (Date.now() < deadline) {
    if (state === 'dlq') {
      const { Messages } = await sqs.send(
        new ReceiveMessageCommand({ QueueUrl, WaitTimeSeconds: 2, VisibilityTimeout: 0 }),
      )

      if (Messages?.[0]) {
        const event = JSON.parse(Messages[0].Body ?? '')
        taskEnvelopeSchema.parse(event)
        assert.equal(event.id, eventId, 'Outro evento chegou à DLQ.')

        return
      }
    } else {
      const { Attributes } = await sqs.send(
        new GetQueueAttributesCommand({
          QueueUrl,
          AttributeNames: ['ApproximateNumberOfMessages', 'ApproximateNumberOfMessagesNotVisible'],
        }),
      )
      const visible = Number(Attributes?.ApproximateNumberOfMessages)
      const inFlight = Number(Attributes?.ApproximateNumberOfMessagesNotVisible)

      if ((state === 'pending' && visible >= 2) || (state === 'empty' && visible + inFlight === 0)) {
        return
      }

      await sleep(500)
    }
  }

  throw new Error(`A fila não atingiu o estado esperado: ${state}.`)
}

await waitForQueue(process.argv[2], process.argv[3])
