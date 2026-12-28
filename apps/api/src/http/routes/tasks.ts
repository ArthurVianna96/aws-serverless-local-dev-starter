import {
  createTaskSchema,
  taskListSchema,
  taskParamsSchema,
  taskQuerySchema,
  taskSchema,
} from '@starter/contracts/tasks'
import type { TaskService } from '@starter/features/tasks'
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import { presentTask } from '../presenters.js'

type TaskRouteOptions = {
  tasks: Pick<TaskService, 'create' | 'get' | 'list' | 'complete'>
}

export const taskRoutes: FastifyPluginAsyncZod<TaskRouteOptions> = async (app, { tasks }) => {
  app.post(
    '/tasks',
    {
      schema: {
        summary: 'Criar ou recuperar pelo ID',
        body: createTaskSchema,
        response: { 201: taskSchema, 200: taskSchema },
      },
    },
    async (request, reply) => {
      const { created, task } = await tasks.create(request.body)

      return reply
        .code(created ? 201 : 200)
        .header('location', `/tasks/${task.id}`)
        .send(presentTask(task))
    },
  )

  app.get(
    '/tasks',
    {
      schema: {
        summary: 'Consultar as 100 tarefas mais recentes',
        querystring: taskQuerySchema,
        response: { 200: taskListSchema },
      },
    },
    async (request) => ({
      items: (await tasks.list(request.query.projectId)).map(presentTask),
    }),
  )

  app.get(
    '/tasks/:id',
    {
      schema: {
        summary: 'Consultar tarefa',
        params: taskParamsSchema,
        response: { 200: taskSchema },
      },
    },
    async (request) => presentTask(await tasks.get(request.params.id)),
  )

  app.post(
    '/tasks/:id/complete',
    {
      schema: {
        summary: 'Concluir tarefa',
        params: taskParamsSchema,
        response: { 200: taskSchema },
      },
    },
    async (request) => presentTask(await tasks.complete(request.params.id)),
  )
}
