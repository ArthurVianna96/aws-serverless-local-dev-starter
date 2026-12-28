import type { Connection } from '@starter/database'
import {
  type CreateProject,
  createProjectService,
  InvalidProject,
  ProjectConflict,
} from '@starter/features/projects'
import { type CreateTask, createTaskService, type Task, TaskConflict } from '@starter/features/tasks'

type Input = CreateProject & { tasks: Pick<CreateTask, 'id' | 'title'>[] }

export function createProjectWithTasksWorkflow(db: Connection) {
  return async (input: Input) => {
    const ids = new Set(input.tasks.map((task) => task.id.toLowerCase()))

    if (ids.size !== input.tasks.length || ids.size === 0 || ids.size > 20) {
      throw new InvalidProject('Informe de 1 a 20 tarefas com IDs diferentes.')
    }

    return db.transaction(async (tx) => {
      const projects = createProjectService(tx)
      const tasks = createTaskService(tx)
      const result = await projects.create({ id: input.id, name: input.name })
      const projectId = result.project.id

      if (!result.created) {
        const initial = await tasks.listInitial(projectId)

        if (!sameInitialTasks(input.tasks, initial)) {
          throw new ProjectConflict('As tarefas iniciais deste projeto são diferentes.')
        }

        return { ...result, tasks: initial }
      }

      const initial: Task[] = []

      for (const [position, item] of input.tasks.entries()) {
        const created = await tasks.create({ ...item, projectId }, position)

        if (!created.created) {
          throw new TaskConflict('Este ID já pertence a outra tarefa.')
        }

        initial.push(created.task)
      }

      return { ...result, tasks: initial }
    })
  }
}

function sameInitialTasks(requested: Input['tasks'], saved: Task[]) {
  return (
    requested.length === saved.length &&
    requested.every((item, index) => {
      const task = saved[index]

      return task?.id === item.id.toLowerCase() && task.title === item.title.trim()
    })
  )
}

export type CreateProjectWithTasks = ReturnType<typeof createProjectWithTasksWorkflow>
