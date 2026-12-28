import { randomUUID } from 'node:crypto'
import { maxTitleLength as contractLimit } from '@starter/contracts/tasks'
import { testDatabase } from '@starter/database/testing'
import { createTaskService } from '@starter/features/tasks'
import { expect, it } from 'vitest'
import { InvalidTitle, maxTitleLength, TaskConflict } from '../src/tasks/domain/task.js'

it('valida título também em chamadas internas e não sobrescreve no conflito', async ({
  onTestFinished,
}) => {
  const { scope, close } = await testDatabase()
  onTestFinished(close)
  expect(contractLimit).toBe(maxTitleLength)
  const tasks = scope.create(createTaskService)
  const id = randomUUID()
  await expect(tasks.create({ id, title: '  ' })).rejects.toThrow(InvalidTitle)
  await tasks.create({ id, title: ' Ler ' })
  await expect(tasks.create({ id, title: 'Outro' })).rejects.toThrow(TaskConflict)
  expect((await tasks.get(id)).title).toBe('Ler')
})
