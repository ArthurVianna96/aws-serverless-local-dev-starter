import {
  CreateEventBusCommand,
  PutRuleCommand,
  PutTargetsCommand,
  ResourceAlreadyExistsException,
} from '@aws-sdk/client-eventbridge'
import {
  CreateQueueCommand,
  GetQueueAttributesCommand,
  SetQueueAttributesCommand,
} from '@aws-sdk/client-sqs'
import { busName, deadLetterQueueName, localClients, queueName } from '../src/clients.js'
import { taskSource, taskType } from '../src/tasks/eventbridge.js'

const { sqs, events } = localClients()

async function createQueue(name: string, attributes: Record<string, string>) {
  const { QueueUrl } = await sqs.send(
    new CreateQueueCommand({ QueueName: name, Attributes: attributes }),
  )

  if (!QueueUrl) {
    throw new Error(`Falha ao criar a fila ${name}.`)
  }

  const { Attributes } = await sqs.send(
    new GetQueueAttributesCommand({ QueueUrl, AttributeNames: ['QueueArn'] }),
  )

  if (!Attributes?.QueueArn) {
    throw new Error(`ARN ausente na fila ${name}.`)
  }

  return { url: QueueUrl, arn: Attributes.QueueArn }
}

const dlq = await createQueue(deadLetterQueueName, {})
const queue = await createQueue(queueName, {
  VisibilityTimeout: '8',
  RedrivePolicy: JSON.stringify({ deadLetterTargetArn: dlq.arn, maxReceiveCount: 3 }),
})

try {
  await events.send(new CreateEventBusCommand({ Name: busName }))
} catch (error) {
  if (!(error instanceof ResourceAlreadyExistsException)) {
    throw error
  }
}

const rule = 'task-requested'
const { RuleArn } = await events.send(
  new PutRuleCommand({
    EventBusName: busName,
    Name: rule,
    State: 'ENABLED',
    EventPattern: JSON.stringify({ source: [taskSource], 'detail-type': [taskType] }),
  }),
)

if (!RuleArn) {
  throw new Error('ARN ausente na regra.')
}

const policy = {
  Version: '2012-10-17',
  Statement: [
    {
      Effect: 'Allow',
      Principal: { Service: 'events.amazonaws.com' },
      Action: 'sqs:SendMessage',
      Resource: queue.arn,
      Condition: { ArnEquals: { 'aws:SourceArn': RuleArn } },
    },
  ],
}
await sqs.send(
  new SetQueueAttributesCommand({ QueueUrl: queue.url, Attributes: { Policy: JSON.stringify(policy) } }),
)
const result = await events.send(
  new PutTargetsCommand({
    EventBusName: busName,
    Rule: rule,
    Targets: [{ Id: 'tasks', Arn: queue.arn }],
  }),
)

if (result.FailedEntryCount || result.FailedEntries?.length) {
  throw new Error(`Falha no destino: ${JSON.stringify(result.FailedEntries)}`)
}

console.log('Regra pronta', RuleArn, queue.arn, dlq.arn)
