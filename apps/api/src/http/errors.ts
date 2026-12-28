import { InvalidProject, ProjectConflict, ProjectNotFound } from '@starter/features/projects'
import { InvalidTitle, TaskConflict, TaskNotFound, UnknownTaskProject } from '@starter/features/tasks'
import fp from 'fastify-plugin'

export const errorPlugin = fp(
  async (app) => {
    app.setErrorHandler((error, req, reply) => {
      const send = (status: number, code: string, message: string) =>
        reply.code(status).send({ code, message, requestId: req.id })

      if (error instanceof TaskConflict || error instanceof ProjectConflict) {
        return send(409, 'ID_CONFLICT', error.message)
      }

      if (
        error instanceof TaskNotFound ||
        error instanceof ProjectNotFound ||
        error instanceof UnknownTaskProject
      ) {
        return send(404, 'NOT_FOUND', error.message)
      }

      if (error instanceof InvalidProject) {
        return send(400, 'INVALID_PROJECT', error.message)
      }

      if (error instanceof InvalidTitle) {
        return send(400, 'INVALID_TITLE', error.message)
      }

      if (
        error instanceof Error &&
        'statusCode' in error &&
        typeof error.statusCode === 'number' &&
        error.statusCode >= 400 &&
        error.statusCode < 500
      ) {
        return send(error.statusCode, 'INVALID_REQUEST', 'Confira o formato da requisição.')
      }

      req.log.error({ errorType: error instanceof Error ? error.name : 'unknown' }, 'Falha na operação')

      return send(500, 'INTERNAL_ERROR', 'Não foi possível concluir a operação.')
    })

    app.setNotFoundHandler((req, reply) =>
      reply.code(404).send({
        code: 'ROUTE_NOT_FOUND',
        message: 'Rota não encontrada.',
        requestId: req.id,
      }),
    )
  },
  { name: 'errors' },
)
