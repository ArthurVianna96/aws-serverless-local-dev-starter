import { taskRequestedSchema } from '@starter/contracts/tasks'
import type { TaskService } from '@starter/features/tasks'
import { type ReportFailure, sqsConsumer } from '../batch.js'
import { taskEnvelopeSchema } from './eventbridge.js'

function parseMessage(body: string) {
  const message: unknown = JSON.parse(body)

  if (
    message &&
    typeof message === 'object' &&
    ('detail' in message || 'source' in message || 'detail-type' in message)
  ) {
    return taskEnvelopeSchema.parse(message).detail
  }

  return taskRequestedSchema.parse(message)
}

export function taskConsumer(tasks: Pick<TaskService, 'create'>, onError?: ReportFailure) {
  return sqsConsumer((body) => tasks.create(parseMessage(body).data), onError)
}
