export type Task = Readonly<{
  id: string
  title: string
  projectId: string | null
  createdAt: Date
  completedAt: Date | null
}>

export type CreateTask = Pick<Task, 'id' | 'title'> & { projectId?: string }

export const maxTitleLength = 160

export class InvalidTitle extends Error {
  override name = 'InvalidTitle'
}

export class TaskConflict extends Error {
  override name = 'TaskConflict'
}

export class TaskNotFound extends Error {
  override name = 'TaskNotFound'
}

export class UnknownTaskProject extends Error {
  override name = 'UnknownTaskProject'
}

export function newTask(input: CreateTask, createdAt: Date): Task {
  const title = input.title.trim()

  if (!title || title.length > maxTitleLength) {
    throw new InvalidTitle('Informe um título de até 160 caracteres.')
  }

  return {
    id: input.id.toLowerCase(),
    title,
    projectId: input.projectId?.toLowerCase() ?? null,
    createdAt,
    completedAt: null,
  }
}
