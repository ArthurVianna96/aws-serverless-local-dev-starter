import type { Project } from '@starter/features/projects'
import type { Task } from '@starter/features/tasks'

export function presentProject(project: Project) {
  return { ...project, createdAt: project.createdAt.toISOString() }
}

export function presentTask(task: Task) {
  return {
    ...task,
    createdAt: task.createdAt.toISOString(),
    completedAt: task.completedAt?.toISOString() ?? null,
  }
}
