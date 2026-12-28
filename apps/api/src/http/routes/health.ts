import type { FastifyPluginAsync } from 'fastify'

type HealthRouteOptions = {
  checkReady: () => Promise<void>
}

export const healthRoutes: FastifyPluginAsync<HealthRouteOptions> = async (app, { checkReady }) => {
  app.get('/health/live', async () => ({ status: 'ok' }))

  app.get('/health/ready', async (_, reply) => {
    try {
      await checkReady()

      return { status: 'ready' }
    } catch {
      return reply.code(503).send({ status: 'unavailable' })
    }
  })
}
