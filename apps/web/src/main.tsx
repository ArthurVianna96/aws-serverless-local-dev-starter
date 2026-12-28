import '@starter/ui/styles/index.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { httpTasks } from './task-client'
import { TaskScreen } from './task-screen'

async function bootstrap() {
  const target = document.getElementById('root')

  if (!target) {
    throw new Error('Elemento raiz ausente.')
  }

  const prototype = import.meta.env.MODE === 'prototype'
  const client = prototype ? (await import('./prototype')).prototypeTasks() : httpTasks
  createRoot(target).render(
    <StrictMode>
      <TaskScreen client={client} prototype={prototype} showThemes />
    </StrictMode>,
  )
}

void bootstrap()
