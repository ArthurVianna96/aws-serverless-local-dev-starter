import {
  createProjectSchema,
  projectListSchema,
  projectParamsSchema,
  projectSchema,
  projectWithTasksSchema,
} from '@starter/contracts/projects'
import type { ProjectService } from '@starter/features/projects'
import type { CreateProjectWithTasks } from '@starter/workflows/create-project-with-tasks'
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import { presentProject, presentTask } from '../presenters.js'

type ProjectRouteOptions = {
  projects: Pick<ProjectService, 'get' | 'list'>
  createProject: CreateProjectWithTasks
}

export const projectRoutes: FastifyPluginAsyncZod<ProjectRouteOptions> = async (
  app,
  { projects, createProject },
) => {
  app.post(
    '/projects',
    {
      schema: {
        summary: 'Criar projeto com tarefas iniciais',
        body: createProjectSchema,
        response: { 201: projectWithTasksSchema, 200: projectWithTasksSchema },
      },
    },
    async (request, reply) => {
      const { created, project, tasks } = await createProject(request.body)

      return reply
        .code(created ? 201 : 200)
        .header('location', `/projects/${project.id}`)
        .send({ ...presentProject(project), tasks: tasks.map(presentTask) })
    },
  )

  app.get(
    '/projects',
    {
      schema: {
        summary: 'Listar os 100 projetos mais recentes',
        response: { 200: projectListSchema },
      },
    },
    async () => ({ items: (await projects.list()).map(presentProject) }),
  )

  app.get(
    '/projects/:id',
    {
      schema: {
        summary: 'Consultar projeto',
        params: projectParamsSchema,
        response: { 200: projectSchema },
      },
    },
    async (request) => presentProject(await projects.get(request.params.id)),
  )
}
