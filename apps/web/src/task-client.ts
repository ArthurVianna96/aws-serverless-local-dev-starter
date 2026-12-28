import {
  type CreateProject,
  createProjectSchema,
  type Project,
  type ProjectWithTasks,
  projectListSchema,
  projectWithTasksSchema,
} from '@starter/contracts/projects'
import {
  type CreateTask,
  createTaskSchema,
  type Task,
  taskListSchema,
  taskSchema,
} from '@starter/contracts/tasks'

// Porta da tela. O protótipo e as stories simulam a API no navegador.
export interface TaskClient {
  list(signal: AbortSignal, projectId?: string): Promise<Task[]>
  listProjects(signal: AbortSignal): Promise<Project[]>
  createProject(input: CreateProject): Promise<ProjectWithTasks>
  create(input: CreateTask): Promise<Task>
  complete(id: string): Promise<Task>
}

async function request(path: string, init: RequestInit): Promise<unknown> {
  const response = await fetch(`/api${path}`, init)

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`)
  }

  return response.json()
}

export const httpTasks: TaskClient = {
  async list(signal, projectId) {
    const query = projectId ? `?${new URLSearchParams({ projectId })}` : ''

    return taskListSchema.parse(await request(`/tasks${query}`, { signal })).items
  },

  async listProjects(signal) {
    return projectListSchema.parse(await request('/projects', { signal })).items
  },

  async createProject(input) {
    const data = await request('/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(createProjectSchema.parse(input)),
    })

    return projectWithTasksSchema.parse(data)
  },

  async create(input) {
    const data = await request('/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(createTaskSchema.parse(input)),
    })

    return taskSchema.parse(data)
  },

  async complete(id) {
    const data = await request(`/tasks/${encodeURIComponent(id)}/complete`, { method: 'POST' })

    return taskSchema.parse(data)
  },
}
