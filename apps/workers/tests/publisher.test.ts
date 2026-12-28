import { randomUUID } from 'node:crypto'
import { PutEventsCommand } from '@aws-sdk/client-eventbridge'
import { afterEach, expect, it, vi } from 'vitest'
import { publish } from '../scripts/events.js'
import { localClients } from '../src/clients.js'

afterEach(() => {
  vi.unstubAllEnvs()
})

it('publica uma tarefa normalizada e confere o resultado individual de PutEvents', async () => {
  const eventId = randomUUID()
  const data = { id: randomUUID(), title: 'Revisar proposta', projectId: randomUUID() }
  const send = vi
    .fn()
    .mockResolvedValueOnce({ Entries: [{ EventId: eventId }], FailedEntryCount: 0 })
    .mockResolvedValueOnce({ Entries: [{ EventId: eventId }], FailedEntryCount: 1 })
    .mockResolvedValueOnce({ Entries: [{ ErrorCode: 'InternalFailure' }] })
    .mockResolvedValueOnce({ Entries: [{}] })
  const events = { send }

  await expect(publish(events, { ...data, title: ' Revisar proposta ' })).resolves.toBe(eventId)
  const command = send.mock.calls[0]?.[0]
  expect(command).toBeInstanceOf(PutEventsCommand)
  expect(command?.input).toEqual({
    Entries: [
      {
        EventBusName: 'starter',
        Source: 'starter.tasks',
        DetailType: 'TaskRequested.v1',
        Detail: JSON.stringify({ type: 'TaskRequested.v1', data }),
      },
    ],
  })
  await expect(publish(events, data)).rejects.toThrow('PutEvents')
  await expect(publish(events, data)).rejects.toThrow('InternalFailure')
  await expect(publish(events, data)).rejects.toThrow('sem ID')
})

it('impede que os clientes locais sigam endpoints externos ou rodem em produção', async () => {
  vi.stubEnv('NODE_EXTRA_CA_CERTS', undefined)
  expect(localClients).toThrow('CA do emulador')
  vi.stubEnv('NODE_EXTRA_CA_CERTS', '/home/emulator/.aws/emulator/9297/ca.pem')
  vi.stubEnv('NODE_ENV', 'production')
  expect(localClients).toThrow('Compose')
  vi.stubEnv('NODE_ENV', 'test')
  vi.stubEnv('AWS_ENDPOINT_URL', 'https://example.invalid')
  const { events, sqs } = localClients()
  const endpoint = { protocol: 'https:', hostname: '127.0.0.1', port: 9297 }
  expect(await events.config.endpoint?.()).toMatchObject(endpoint)
  expect(await sqs.config.endpoint?.()).toMatchObject(endpoint)
  expect(sqs.config.useQueueUrlAsEndpoint).toBe(false)
})
