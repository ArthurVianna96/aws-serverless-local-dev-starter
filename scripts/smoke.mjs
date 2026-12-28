import { strict as assert } from 'node:assert'
import { randomUUID } from 'node:crypto'

const base = 'http://127.0.0.1:5180/api'
const task = { id: randomUUID(), title: 'Revisar proposta' }

async function post(path, expected, data) {
  const response = await fetch(base + path, {
    method: 'POST',
    ...(data ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) } : {}),
  })
  assert.equal(response.status, expected)

  return response.json()
}

await post('/tasks', 201, task)
await post('/tasks', 200, task)
await post('/tasks', 409, { ...task, title: 'Outro título' })
const path = `/tasks/${task.id}/complete`
const done = await post(path, 200)
assert.ok(done.completedAt)
assert.deepEqual(await post(path, 200), done)
assert.deepEqual(await (await fetch(`${base}/tasks/${task.id}`)).json(), done)
const project = { id: randomUUID(), name: 'Site', tasks: [{ id: randomUUID(), title: 'Publicar' }] }
const created = await post('/projects', 201, project)
assert.deepEqual(await post('/projects', 200, project), created)
assert.equal(created.tasks[0].projectId, project.id)
assert.deepEqual(
  (await (await fetch(`${base}/tasks?projectId=${project.id}`)).json()).items,
  created.tasks,
)
console.log('PASS Vite → Fastify → PostgreSQL. Tarefa', task.id, 'e projeto', project.id)
