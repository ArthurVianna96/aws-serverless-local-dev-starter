import { z } from 'zod'
import { initialTaskSchema, taskSchema } from './tasks.js'

export const maxProjectNameLength = 100

export const maxInitialTasks = 20

export const projectParamsSchema = z.object({ id: z.uuid() })

export const createProjectSchema = z.strictObject({
  id: z.uuid(),
  name: z.string().trim().min(1).max(maxProjectNameLength),
  tasks: z
    .array(initialTaskSchema)
    .min(1)
    .max(maxInitialTasks)
    .refine(
      (items) => new Set(items.map((item) => item.id.toLowerCase())).size === items.length,
      'IDs de tarefas repetidos.',
    ),
})

export const projectSchema = projectParamsSchema.extend({
  name: z.string(),
  createdAt: z.iso.datetime(),
})

export const projectListSchema = z.object({ items: z.array(projectSchema) })

export const projectWithTasksSchema = projectSchema.extend({ tasks: z.array(taskSchema) })

export type CreateProject = z.infer<typeof createProjectSchema>

export type Project = z.infer<typeof projectSchema>

export type ProjectWithTasks = z.infer<typeof projectWithTasksSchema>
