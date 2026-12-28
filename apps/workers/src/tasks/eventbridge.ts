import { taskRequestedSchema } from '@starter/contracts/tasks'
import { z } from 'zod'

export const taskSource = 'starter.tasks'

export const taskType = taskRequestedSchema.shape.type.value

export const taskEnvelopeSchema = z.object({
  source: z.literal(taskSource),
  'detail-type': z.literal(taskType),
  detail: taskRequestedSchema,
})
