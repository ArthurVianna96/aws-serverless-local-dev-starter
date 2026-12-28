import { type EventBridgeClient, PutEventsCommand } from '@aws-sdk/client-eventbridge'
import { type CreateTask, taskRequestedSchema } from '@starter/contracts/tasks'
import { busName } from '../src/clients.js'
import { taskSource, taskType } from '../src/tasks/eventbridge.js'

export async function publish(
  events: Pick<EventBridgeClient, 'send'>,
  task: CreateTask,
  detailType: string = taskType,
  source = taskSource,
) {
  const detail = taskRequestedSchema.parse({ type: taskType, data: task })
  const result = await events.send(
    new PutEventsCommand({
      Entries: [
        {
          EventBusName: busName,
          Source: source,
          DetailType: detailType,
          Detail: JSON.stringify(detail),
        },
      ],
    }),
  )
  const entry = result.Entries?.[0]

  if (result.FailedEntryCount || result.Entries?.length !== 1 || entry?.ErrorCode || !entry?.EventId) {
    throw new Error(`PutEvents falhou: ${entry?.ErrorCode ?? 'resposta sem ID do evento'}`)
  }

  return entry.EventId
}
