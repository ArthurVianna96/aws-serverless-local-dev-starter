import {
  createProjectSchema,
  type Project,
  projectListSchema,
  projectWithTasksSchema,
} from '@starter/contracts/projects'
import { createTaskSchema, type Task, taskListSchema, taskSchema } from '@starter/contracts/tasks'
import type { TaskClient } from './task-client'

const sample = [
  'Revisar a proposta de integração',
  'Compartilhar o roteiro da demonstração',
  'Validar o cadastro em homologação',
  'Agendar a revisão com o time de design',
  'Publicar as notas da versão',
  'Atualizar o diagrama da API',
]

function seed(projects: Project[]): Task[] {
  const now = Date.now()

  return sample.map((title, index) => ({
    id: crypto.randomUUID(),
    title,
    projectId: projects[index % 3]?.id ?? null,
    createdAt: new Date(now - [20, 95, 260, 1450, 1680, 3020][index] * 60000).toISOString(),
    completedAt: index < 4 ? null : new Date(now - index * 3600000).toISOString(),
  }))
}

export type Trace = {
  operation: string
  request?: unknown
  response: unknown
  failed: boolean
}

type Simulation = {
  empty?: boolean
  delay?: () => number
  shouldFail?: () => boolean
  onTrace?: (trace: Trace) => void
}

// Cada montagem do laboratório ganha sua própria lista. Nenhuma chamada sai do navegador.
export function prototypeTasks(options: Simulation = {}): TaskClient {
  const projects: Project[] = options.empty
    ? []
    : ['Integração', 'Produto'].map((name) => ({
        id: crypto.randomUUID(),
        name,
        createdAt: new Date().toISOString(),
      }))

  const tasks = options.empty ? [] : seed(projects)
  const initial = new Map<string, string[]>()

  async function simulate<T>(
    operation: string,
    request: unknown,
    run: () => T,
    signal?: AbortSignal,
  ): Promise<T> {
    await new Promise((resolve) => setTimeout(resolve, options.delay?.() ?? 200))

    signal?.throwIfAborted()

    try {
      if (options.shouldFail?.()) {
        throw new Error('Falha simulada')
      }

      const response = run()
      options.onTrace?.({ operation, request, response, failed: false })

      return response
    } catch (error) {
      options.onTrace?.({ operation, request, response: String(error), failed: true })

      throw error
    }
  }

  return {
    async list(signal, projectId) {
      const result = await simulate(
        projectId ? `GET /api/tasks?projectId=${projectId}` : 'GET /api/tasks',
        undefined,
        () =>
          taskListSchema.parse({
            items: tasks.filter((t) => !projectId || t.projectId === projectId).slice(0, 100),
          }),
        signal,
      )

      return result.items
    },

    async listProjects(signal) {
      const result = await simulate(
        'GET /api/projects',
        undefined,
        () => projectListSchema.parse({ items: projects.slice(0, 100) }),
        signal,
      )

      return result.items
    },

    createProject(input) {
      return simulate('POST /api/projects', input, () => {
        const { id, name, tasks: rows } = createProjectSchema.parse(input)

        const previous = projects.find((project) => project.id === id)

        if (previous) {
          const saved = initial.get(id)?.map((key) => tasks.find((task) => task.id === key))

          if (
            previous.name !== name ||
            saved?.length !== rows.length ||
            rows.some((row, index) => saved[index]?.id !== row.id || saved[index]?.title !== row.title)
          ) {
            throw new Error('Identificador já utilizado')
          }

          return projectWithTasksSchema.parse({ ...previous, tasks: saved })
        }

        if (rows.some((row) => tasks.some((task) => task.id === row.id))) {
          throw new Error('Identificador já utilizado')
        }

        const createdAt = new Date().toISOString()
        const project = { id, name, createdAt }

        const result = projectWithTasksSchema.parse({
          ...project,
          tasks: rows.map((row) => ({
            ...row,
            projectId: id,
            createdAt,
            completedAt: null,
          })),
        })

        initial.set(
          id,
          rows.map((row) => row.id),
        )

        projects.unshift(project)
        tasks.unshift(...result.tasks)

        return result
      })
    },

    create(input) {
      return simulate('POST /api/tasks', input, () => {
        const parsed = createTaskSchema.parse(input)

        const existing = tasks.find((task) => task.id === parsed.id)

        if (existing) {
          if (existing.title !== parsed.title || existing.projectId !== (parsed.projectId ?? null)) {
            throw new Error('Identificador já utilizado')
          }

          return existing
        }

        if (parsed.projectId && !projects.some((project) => project.id === parsed.projectId)) {
          throw new Error('Projeto não encontrado')
        }

        const task = taskSchema.parse({
          ...parsed,
          projectId: parsed.projectId ?? null,
          createdAt: new Date().toISOString(),
          completedAt: null,
        })
        tasks.unshift(task)

        return task
      })
    },

    complete(id) {
      return simulate(`POST /api/tasks/${id}/complete`, undefined, () => {
        const index = tasks.findIndex((task) => task.id === id)

        const task = tasks[index]

        if (!task) {
          throw new Error('Tarefa não encontrada')
        }

        if (task.completedAt) {
          return task
        }

        const updated = taskSchema.parse({ ...task, completedAt: new Date().toISOString() })
        tasks[index] = updated

        return updated
      })
    },
  }
}
