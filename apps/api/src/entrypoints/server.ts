import { openServices } from '@starter/features'
import { buildApp } from '../app.js'
import { readEnv } from '../config/env.js'
import openapi from '../http/openapi.js'

const env = readEnv()
const scope = await openServices()
const app = buildApp(scope, env, env.NODE_ENV === 'development' ? openapi : undefined)

app.addHook('onClose', scope.close)

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, async () => {
    await app.close()
  })
}

try {
  await app.listen({ port: env.PORT, host: env.HOST })
} catch (error) {
  await app.close()

  throw error
}
