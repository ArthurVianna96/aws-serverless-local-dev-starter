import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { openServices } from '@starter/features'
import { createTaskService } from '@starter/features/tasks'
import { z } from 'zod'
import { taskConsumer } from '../src/tasks/consumer.js'

// O envelope externo pertence ao transporte. Cada body é validado no consumidor.
const batch = z.object({
  Records: z.array(z.object({ body: z.string(), messageId: z.string().min(1) })).min(1),
})
const file = resolve(process.argv[2] ?? 'infra/aws/events/sqs.json')
const event = batch.parse(JSON.parse(await readFile(file, 'utf8')))

if (process.env.NODE_ENV === 'production' || process.env.DATABASE_SECRET_ARN) {
  throw new Error('O comando event:local exige DATABASE_URL fora de produção.')
}

const scope = await openServices()

try {
  const result = await taskConsumer(scope.create(createTaskService))(event)
  console.log(result)

  if (result.batchItemFailures.length) {
    process.exitCode = 1
  } else {
    console.log('Confira as tarefas na aplicação conectada ao mesmo banco.')
  }
} finally {
  await scope.close()
}
