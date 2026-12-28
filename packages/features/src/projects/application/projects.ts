import type { Connection } from '@starter/database'
import { createPostgresProjectRepository } from '../adapters/postgres/index.js'
import {
  type CreateProject,
  newProject,
  type Project,
  ProjectConflict,
  ProjectNotFound,
} from '../domain/project.js'

export interface ProjectRepository {
  insert(project: Project): Promise<boolean>
  findById(id: string): Promise<Project | null>
  listRecent(limit: number): Promise<Project[]>
}

export function createProjectService(db: Connection) {
  return projectService(createPostgresProjectRepository(db))
}

export function projectService(repository: ProjectRepository, now = () => new Date()) {
  async function get(id: string) {
    const project = await repository.findById(id.toLowerCase())

    if (!project) {
      throw new ProjectNotFound('Projeto não encontrado.')
    }

    return project
  }

  async function create(input: CreateProject) {
    const project = newProject(input, now())

    if (await repository.insert(project)) {
      return { created: true, project }
    }

    const existing = await get(project.id)

    if (existing.name !== project.name) {
      throw new ProjectConflict('Este ID já pertence a outro projeto.')
    }

    return { created: false, project: existing }
  }

  return { create, get, list: () => repository.listRecent(100) }
}

export type ProjectService = ReturnType<typeof projectService>
