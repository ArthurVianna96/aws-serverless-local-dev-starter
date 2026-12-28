import { randomUUID } from 'node:crypto'
import { maxProjectNameLength } from '@starter/contracts/projects'
import { testDatabase } from '@starter/database/testing'
import {
  createProjectService,
  InvalidProject,
  ProjectConflict,
  ProjectNotFound,
} from '@starter/features/projects'
import { expect, it } from 'vitest'
import { newProject } from '../src/projects/domain/project.js'

it('normaliza o projeto e rejeita nomes vazios ou longos', () => {
  const id = randomUUID()
  const now = new Date()
  expect(newProject({ id: id.toUpperCase(), name: ' Feira ' }, now)).toEqual({
    id,
    name: 'Feira',
    createdAt: now,
  })

  for (const name of ['  ', 'x'.repeat(maxProjectNameLength + 1)]) {
    expect(() => newProject({ id, name }, now)).toThrow(InvalidProject)
  }
})

it('distingue projeto inexistente, reenvio e conflito com o mesmo ID', async ({ onTestFinished }) => {
  const { scope, close } = await testDatabase()
  onTestFinished(close)
  const projects = scope.create(createProjectService)
  const input = { id: randomUUID(), name: 'Feira' }

  await expect(projects.get(input.id)).rejects.toThrow(ProjectNotFound)
  const { project } = await projects.create(input)
  expect(await projects.create(input)).toEqual({ created: false, project })
  await expect(projects.create({ ...input, name: 'Outro' })).rejects.toThrow(ProjectConflict)
  expect(await projects.list()).toEqual([project])
})
