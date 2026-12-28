import { z } from 'zod'

export const maxTitleLength = 160

export const taskIdSchema = z.uuid()

export const taskParamsSchema = z.object({ id: taskIdSchema })

export const taskQuerySchema = z.object({ projectId: z.uuid().optional() })

export const initialTaskSchema = z.strictObject({
  id: taskIdSchema,
  title: z.string().trim().min(1).max(maxTitleLength),
})

export const createTaskSchema = initialTaskSchema.extend({ projectId: z.uuid().optional() })

export const taskSchema = z.object({
  id: taskIdSchema,
  title: z.string(),
  projectId: z.uuid().nullable(),
  createdAt: z.iso.datetime(),
  completedAt: z.iso.datetime().nullable(),
})

export const taskListSchema = z.object({ items: z.array(taskSchema) })

export const taskRequestedSchema = z.object({
  type: z.literal('TaskRequested.v1'),
  data: createTaskSchema,
})

export type CreateTask = z.infer<typeof createTaskSchema>

export type Task = z.infer<typeof taskSchema>

export type TaskRequested = z.infer<typeof taskRequestedSchema>
