import { randomUUID } from 'node:crypto'
import type { ServiceScope } from '@starter/features'
import { createProjectService } from '@starter/features/projects'
import { createTaskService } from '@starter/features/tasks'
import { createProjectWithTasksWorkflow } from '@starter/workflows/create-project-with-tasks'
import Fastify, { type FastifyPluginAsync } from 'fastify'
import { serializerCompiler, validatorCompiler } from 'fastify-type-provider-zod'
import type { Env } from './config/env.js'
import { errorPlugin } from './http/errors.js'
import { healthRoutes } from './http/routes/health.js'
import { projectRoutes } from './http/routes/projects.js'
import { taskRoutes } from './http/routes/tasks.js'

export function buildApp(scope: ServiceScope, env: Env, docs?: FastifyPluginAsync) {
  const app = Fastify({
    logger:
      env.LOG_LEVEL === 'silent'
        ? false
        : {
            level: env.LOG_LEVEL,
            redact: ['req.headers.authorization', 'req.headers.cookie'],
          },
    bodyLimit: 64 * 1024,
    requestIdHeader: false,
    genReqId: () => randomUUID(),
  })

  app.setValidatorCompiler(validatorCompiler)
  app.setSerializerCompiler(serializerCompiler)

  app.addHook('onRequest', async (req, reply) => {
    reply.header('x-request-id', req.id)
  })

  app.register(errorPlugin)

  if (docs) {
    app.register(docs)
  }

  app.register(healthRoutes, { checkReady: scope.checkReady })
  app.register(taskRoutes, { tasks: scope.create(createTaskService) })
  app.register(projectRoutes, {
    projects: scope.create(createProjectService),
    createProject: scope.create(createProjectWithTasksWorkflow),
  })

  return app
}
