import { EventBridgeClient } from '@aws-sdk/client-eventbridge'
import { GetQueueUrlCommand, SQSClient } from '@aws-sdk/client-sqs'
import { fromIni } from '@aws-sdk/credential-provider-ini'

const directory = '/home/emulator/.aws/emulator/9297'

export function localClients() {
  if (
    process.env.NODE_ENV === 'production' ||
    process.env.NODE_EXTRA_CA_CERTS !== `${directory}/ca.pem`
  ) {
    throw new Error('Execute pelo perfil aws do Compose com a CA do emulador.')
  }

  const config = {
    region: 'us-west-2',
    endpoint: 'https://127.0.0.1:9297',
    credentials: fromIni({
      profile: 'default',
      filepath: `${directory}/emulator_credentials`,
      configFilepath: `${directory}/config`,
    }),
    maxAttempts: 3,
    requestHandler: { connectionTimeout: 2000, requestTimeout: 8000, throwOnRequestTimeout: true },
  }

  // A URL devolvida por GetQueueUrl pode ter um domínio da AWS.
  const sqs = new SQSClient({ ...config, useQueueUrlAsEndpoint: false })
  const events = new EventBridgeClient(config)

  return { sqs, events }
}

export const queueName = 'tasks'

export const deadLetterQueueName = 'tasks-dlq'

export const busName = 'starter'

export async function queueUrl(sqs: SQSClient, name = queueName) {
  const { QueueUrl } = await sqs.send(new GetQueueUrlCommand({ QueueName: name }))

  if (!QueueUrl) {
    throw new Error(`Fila ausente: ${name}`)
  }

  return QueueUrl
}
