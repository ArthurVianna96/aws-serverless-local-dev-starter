import { setTimeout as sleep } from 'node:timers/promises'
import { DeleteMessageCommand, ReceiveMessageCommand } from '@aws-sdk/client-sqs'
import { openServices } from '@starter/features'
import { createTaskService } from '@starter/features/tasks'
import { processBatch } from '../batch.js'
import { localClients, queueUrl } from '../clients.js'
import { taskConsumer } from './consumer.js'

if (process.env.DATABASE_SECRET_ARN) {
  throw new Error('O worker local exige DATABASE_URL.')
}

const { sqs } = localClients()
const scope = await openServices()

const shutdown = new AbortController()

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => shutdown.abort())
}

try {
  const QueueUrl = await queueUrl(sqs)
  const consume = taskConsumer(scope.create(createTaskService))

  async function acknowledge(ReceiptHandle: string) {
    await sqs.send(new DeleteMessageCommand({ QueueUrl, ReceiptHandle }))
  }

  await scope.checkReady()
  console.log('Consumidor pronto.')

  while (!shutdown.signal.aborted) {
    try {
      const { Messages } = await sqs.send(
        new ReceiveMessageCommand({
          QueueUrl,
          MaxNumberOfMessages: 5,
          WaitTimeSeconds: 3,
          MessageSystemAttributeNames: ['ApproximateReceiveCount'],
        }),
        { abortSignal: shutdown.signal },
      )

      if (Messages?.length) {
        for (const message of Messages) {
          console.log(
            'Recebida',
            message.MessageId,
            'tentativa',
            message.Attributes?.ApproximateReceiveCount,
          )
        }

        await processBatch(Messages, consume, acknowledge)
      }
    } catch (error) {
      if (shutdown.signal.aborted) {
        break
      }

      console.error('Falha no ciclo de consumo', error instanceof Error ? error.name : 'unknown')
      await sleep(1000)
    }
  }
} finally {
  sqs.destroy()
  await scope.close()
}
