import { randomUUID } from 'node:crypto'
import { createTaskSchema } from '@starter/contracts/tasks'
import { localClients } from '../src/clients.js'
import { publish } from './events.js'

const [title = 'Revisar proposta', id = randomUUID(), projectId] = process.argv.slice(2)
const task = createTaskSchema.parse({ id, title, projectId })
const { events } = localClients()
const eventId = await publish(events, task)
console.log(JSON.stringify({ eventId, ...task }))
