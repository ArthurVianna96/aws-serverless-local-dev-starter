import { openServices } from '@starter/features'
import { createTaskService } from '@starter/features/tasks'
import type { SQSEvent } from 'aws-lambda'
import { taskConsumer } from './consumer.js'

async function init() {
  const scope = await openServices()

  try {
    return taskConsumer(scope.create(createTaskService))
  } catch (error) {
    await scope.close()

    throw error
  }
}

let instance: ReturnType<typeof init> | undefined

export async function handler(event: SQSEvent) {
  instance ??= init().catch((error) => {
    instance = undefined

    throw error
  })

  return (await instance)(event)
}
