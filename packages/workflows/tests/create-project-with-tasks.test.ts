import { randomUUID } from 'node:crypto'
import { testDatabase } from '@starter/database/testing'
import { createProjectService, InvalidProject, ProjectConflict } from '@starter/features/projects'
import { createTaskService, TaskConflict } from '@starter/features/tasks'
import { createProjectWithTasksWorkflow } from '@starter/workflows/create-project-with-tasks'
import { expect, it } from 'vitest'

function sample() {
  const first = { id: randomUUID(), title: 'Revisar' }
  const second = { id: randomUUID(), title: 'Publicar' }

  return {
    id: randomUUID(),
    name: 'Feira',
    tasks: [first, second] satisfies [typeof first, typeof second],
  }
}

async function scenario() {
  const { scope, close } = await testDatabase()

  return {
    close,
    run: scope.create(createProjectWithTasksWorkflow),
    tasks: scope.create(createTaskService),
    projects: scope.create(createProjectService),
  }
}

it('desfaz a criação do projeto e da primeira tarefa se a segunda conflitar', async ({
  onTestFinished,
}) => {
  const { close, run, tasks, projects } = await scenario()
  onTestFinished(close)
  const input = sample()
  const existing = await tasks.create(input.tasks[1])

  await expect(run(input)).rejects.toThrow(TaskConflict)
  expect(await projects.list()).toEqual([])
  expect(await tasks.list()).toEqual([existing.task])
})

it('reenvios simultâneos mantêm a ordem inicial, a conclusão e as tarefas adicionadas depois', async ({
  onTestFinished,
}) => {
  const { close, run, tasks } = await scenario()
  onTestFinished(close)
  const input = sample()
  const results = await Promise.all([run(input), run(input)])

  expect(results.filter((r) => r.created)).toHaveLength(1)

  const { task } = await tasks.create({ id: randomUUID(), title: 'Extra', projectId: input.id })
  const done = await tasks.complete(input.tasks[0].id)
  const replay = await run(input)
  expect(replay.tasks).toEqual([done, results[0].tasks[1]])
  expect(await tasks.list(input.id)).toContainEqual(task)
  await expect(run({ ...input, tasks: input.tasks.toReversed() })).rejects.toThrow(ProjectConflict)
  await expect(run({ ...input, tasks: [] })).rejects.toThrow(InvalidProject)
})

it('um conflito não desfaz outro projeto criado em paralelo', async ({ onTestFinished }) => {
  const { close, run, projects, tasks } = await scenario()
  onTestFinished(close)
  const valid = sample()
  const conflict = sample()
  const existing = await tasks.create(conflict.tasks[1])

  const [saved] = await Promise.all([run(valid), expect(run(conflict)).rejects.toThrow(TaskConflict)])

  expect(await projects.list()).toEqual([saved.project])
  expect(await tasks.list(conflict.id)).toEqual([])
  expect(await tasks.get(existing.task.id)).toEqual(existing.task)
  expect(await tasks.list(valid.id)).toHaveLength(2)
})
