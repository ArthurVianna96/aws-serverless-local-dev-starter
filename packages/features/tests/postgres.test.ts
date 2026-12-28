import { randomUUID } from 'node:crypto'
import { testDatabase } from '@starter/database/testing'
import { beforeAll, describe, expect, it } from 'vitest'
import { createPostgresTaskRepository } from '../src/tasks/adapters/postgres/index.js'
import type { TaskRepository } from '../src/tasks/application/tasks.js'
import { taskRepositoryContract } from './task-repository.contract.js'

describe('Drizzle com PostgreSQL', () => {
  let repository: TaskRepository

  beforeAll(async () => {
    const { scope, close } = await testDatabase()
    repository = scope.create(createPostgresTaskRepository)

    return close
  })

  taskRepositoryContract(() => repository)

  it.each(['', '  ', 'x'.repeat(161)])('recusa título inválido no banco (%#)', async (title) => {
    const id = randomUUID()
    await expect(
      repository.insert({ id, title, projectId: null, createdAt: new Date(), completedAt: null }),
    ).rejects.toThrow()
    expect(await repository.findById(id)).toBeNull()
  })
})
