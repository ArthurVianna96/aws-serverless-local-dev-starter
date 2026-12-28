import type { Connection } from '@starter/database'
import { createPostgresTaskRepository } from '../adapters/postgres/index.js'
import { type CreateTask, newTask, type Task, TaskConflict, TaskNotFound } from '../domain/task.js'

export interface TaskRepository {
  /** Insere atomicamente. false se o ID já existir. */
  insert(task: Task, initialPosition?: number): Promise<boolean>
  listInitial(projectId: string): Promise<Task[]>
  listRecent(limit: number, projectId?: string): Promise<Task[]>
  findById(id: string): Promise<Task | null>
  /** Mantém a data da primeira conclusão. null indica ID inexistente. */
  markCompleted(id: string, completedAt: Date): Promise<Task | null>
}

export function createTaskService(db: Connection) {
  return taskService(createPostgresTaskRepository(db))
}

export function taskService(repository: TaskRepository, now = () => new Date()) {
  async function get(id: string) {
    const task = await repository.findById(id.toLowerCase())

    if (!task) {
      throw new TaskNotFound('Tarefa não encontrada.')
    }

    return task
  }

  async function create(input: CreateTask, initialPosition?: number) {
    const task = newTask(input, now())

    // A restrição única decide qual tentativa criou a tarefa, inclusive sob concorrência.
    if (await repository.insert(task, initialPosition)) {
      return { created: true, task }
    }

    const existing = await get(task.id)

    if (existing.title !== task.title || existing.projectId !== task.projectId) {
      throw new TaskConflict('Este ID já pertence a outra tarefa.')
    }

    return { created: false, task: existing }
  }

  async function complete(id: string) {
    const task = await repository.markCompleted(id.toLowerCase(), now())

    if (!task) {
      throw new TaskNotFound('Tarefa não encontrada.')
    }

    return task
  }

  return {
    create,
    get,
    complete,
    list: (projectId?: string) => repository.listRecent(100, projectId),
    listInitial: (projectId: string) => repository.listInitial(projectId),
  }
}

export type TaskService = ReturnType<typeof taskService>
