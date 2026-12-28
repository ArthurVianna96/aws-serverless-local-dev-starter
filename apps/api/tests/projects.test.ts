import { randomUUID } from 'node:crypto'
import { maxInitialTasks, projectWithTasksSchema } from '@starter/contracts/projects'
import { testDatabase } from '@starter/database/testing'
import { expect, it } from 'vitest'
import { buildApp } from '../src/app.js'
import { readEnv } from '../src/config/env.js'

it('cria, lista e consulta um projeto por HTTP e filtra suas tarefas', async ({ onTestFinished }) => {
  const { scope, close } = await testDatabase()
  onTestFinished(close)
  const api = buildApp(scope, readEnv({ LOG_LEVEL: 'silent' }))

  onTestFinished(() => api.close())

  const task = { id: randomUUID(), title: 'Revisar' }
  const input = { id: randomUUID(), name: ' Projeto ', tasks: [task] }

  const create = (payload: typeof input) => api.inject({ method: 'POST', url: '/projects', payload })

  expect((await api.inject(`/projects/${input.id}`)).statusCode).toBe(404)
  expect((await create({ ...input, tasks: [] })).statusCode).toBe(400)
  expect((await create({ ...input, tasks: [task, task] })).statusCode).toBe(400)
  expect((await create({ ...input, name: '  ' })).statusCode).toBe(400)

  const tooMany = Array.from({ length: maxInitialTasks + 1 }, () => ({
    id: randomUUID(),
    title: 'Extra',
  }))

  expect((await create({ ...input, tasks: tooMany })).statusCode).toBe(400)
  const response = await create(input)
  expect(response.statusCode).toBe(201)
  expect(response.headers.location).toBe(`/projects/${input.id}`)
  const { tasks, ...project } = projectWithTasksSchema.parse(response.json())
  expect(project.name).toBe('Projeto')
  expect(tasks[0]).toMatchObject({ ...task, projectId: input.id })
  expect((await create(input)).statusCode).toBe(200)
  expect((await create({ ...input, name: 'Outro' })).statusCode).toBe(409)
  expect((await api.inject('/projects')).json()).toEqual({ items: [project] })
  expect((await api.inject(`/projects/${input.id}`)).json()).toEqual(project)
  expect(
    (
      await api.inject({
        method: 'POST',
        url: '/tasks',
        payload: { id: randomUUID(), title: 'Avulsa' },
      })
    ).statusCode,
  ).toBe(201)
  expect((await api.inject(`/tasks?projectId=${input.id}`)).json()).toEqual({
    items: tasks,
  })
  const missing = await api.inject({
    method: 'POST',
    url: '/tasks',
    payload: { id: randomUUID(), title: 'Extra', projectId: randomUUID() },
  })
  expect(missing.statusCode).toBe(404)
  expect(missing.json().message).toBe('Projeto não encontrado.')
})

it('o POST de projeto desfaz as gravações se a última tarefa já existir', async ({ onTestFinished }) => {
  const { scope, close } = await testDatabase()
  onTestFinished(close)
  const api = buildApp(scope, readEnv({ LOG_LEVEL: 'silent' }))

  onTestFinished(() => api.close())

  const first = { id: randomUUID(), title: 'Primeira' }
  const existing = { id: randomUUID(), title: 'Avulsa' }
  const created = await api.inject({
    method: 'POST',
    url: '/tasks',
    payload: existing,
  })
  expect(created.statusCode).toBe(201)
  const payload = {
    id: randomUUID(),
    name: 'Entrega',
    tasks: [first, existing],
  }
  const response = await api.inject({
    method: 'POST',
    url: '/projects',
    payload,
  })
  expect(response.statusCode).toBe(409)
  expect((await api.inject('/projects')).json()).toEqual({ items: [] })
  expect((await api.inject('/tasks')).json()).toEqual({
    items: [created.json()],
  })
})
