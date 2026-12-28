import awsLambdaFastify from '@fastify/aws-lambda'
import { openServices } from '@starter/features'
import type { APIGatewayProxyEventV2, Context } from 'aws-lambda'
import { buildApp } from '../app.js'
import { readEnv } from '../config/env.js'

async function init() {
  const env = readEnv()
  const scope = await openServices()

  try {
    const app = buildApp(scope, env)
    const proxy = awsLambdaFastify<APIGatewayProxyEventV2>(app)

    await app.ready()

    return proxy
  } catch (error) {
    await scope.close()

    throw error
  }
}

let instance: ReturnType<typeof init> | undefined

export async function handler(event: APIGatewayProxyEventV2, context: Context) {
  instance ??= init().catch((error) => {
    instance = undefined

    throw error
  })

  return (await instance)(event, context)
}
