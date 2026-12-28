import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { setTimeout as sleep } from 'node:timers/promises'

// O teste pausa serviços e remove volumes somente neste projeto descartável.
const project = `tasks-smoke-${randomUUID()}`

function compose(...args) {
  return execFileSync(
    'docker',
    ['compose', '-f', 'infra/local/compose.yaml', '-p', project, '--profile', 'aws', ...args],
    {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'inherit'],
      env: { ...process.env, POSTGRES_PORT: '0', API_PORT: '0' },
      maxBuffer: 10 * 1024 * 1024,
    },
  ).trim()
}

function run(script, ...args) {
  return compose('run', '--rm', '-T', 'init', `apps/workers/scripts/${script}.ts`, ...args)
}

function publish(title, id = randomUUID(), projectId) {
  const result = JSON.parse(run('publish', title, id, ...(projectId ? [projectId] : [])))
  assert.equal(result.id, id)
  assert.ok(result.eventId)
  console.log('PutEvents', result.eventId, id)

  return result
}

async function waitFor(description, predicate) {
  const deadline = Date.now() + 45_000

  while (Date.now() < deadline) {
    if (await predicate()) {
      return
    }

    await sleep(500)
  }

  throw new Error(`Tempo esgotado: ${description}`)
}

async function verify() {
  const api = `http://${compose('port', 'api', '3000')}/tasks`

  const get = (id) => fetch(`${api}/${id}`, { signal: AbortSignal.timeout(5000) })

  compose('stop', 'worker')
  const task = publish('Revisar proposta')
  const duplicate = publish(task.title, task.id)
  assert.notEqual(task.eventId, duplicate.eventId)
  run('check-queue', 'pending')
  assert.equal((await get(task.id)).status, 404)
  compose('restart', '--no-deps', 'worker')
  run('check-queue', 'empty')
  const response = await get(task.id)
  assert.equal(response.status, 200)
  const created = await response.json()
  assert.equal(created.id, task.id)
  assert.equal(created.title, task.title)
  const list = await fetch(api, { signal: AbortSignal.timeout(5000) })
  assert.deepEqual((await list.json()).items, [created])
  console.log('PASS EventBridge -> SQS -> worker -> PostgreSQL -> GET', task.id)

  const projectId = randomUUID()
  const responseProject = await fetch(new URL('/projects', api), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      id: projectId,
      name: 'Site',
      tasks: [{ id: randomUUID(), title: 'Revisar' }],
    }),
    signal: AbortSignal.timeout(5000),
  })
  assert.equal(responseProject.status, 201)
  const extra = publish('Publicar', randomUUID(), projectId)

  await waitFor('tarefa do projeto', async () => (await get(extra.id)).ok)

  const filtered = await fetch(`${api}?projectId=${projectId}`, { signal: AbortSignal.timeout(5000) })
  const { items } = await filtered.json()
  assert.equal(items.length, 2)

  assert.ok(items.some((item) => item.id === extra.id))

  assert.ok(items.every((item) => item.projectId === projectId))

  console.log('PASS projeto HTTP com tarefa via EventBridge', projectId)

  // No Compose de teste, o banco é a única dependência do serviço de migração.
  const { services } = JSON.parse(compose('config', '--format', 'json'))
  const [database] = Object.keys(services.migrate.depends_on)
  compose('stop', database)
  const retry = publish('Recuperar após indisponibilidade')

  await waitFor('falha transitória', () => compose('logs', 'worker').includes('"reason":'))

  compose('start', database)

  await waitFor('reentrega após reinício do banco', async () => (await get(retry.id)).ok)

  assert.equal((await (await get(retry.id)).json()).title, retry.title)
  console.log('PASS reentrega', retry.id)

  const conflict = publish('Título conflitante', task.id)
  run('check-queue', 'dlq', conflict.eventId)
  assert.deepEqual(await (await get(task.id)).json(), created)
  console.log('PASS DLQ', conflict.eventId)
}

// Verifica a conexão antes de agendar a remoção do ambiente.
compose('ps', '-q')

try {
  compose('up', '--build', '-d', '--wait', '--wait-timeout', '150')
  console.log(compose('logs', 'emulator', 'init', 'probe'))
  await verify()
} catch (error) {
  console.error(compose('logs', '--tail', '40'))

  throw error
} finally {
  compose('down', '--volumes', '--rmi', 'local')
}
