import { randomUUID } from 'node:crypto'
import { expect, it } from 'vitest'
import type { TaskRepository } from '../src/tasks/application/tasks.js'
import { newTask } from '../src/tasks/domain/task.js'

const sample = () =>
  newTask({ id: randomUUID(), title: 'Revisar proposta' }, new Date('2026-04-01T09:15:00Z'))

export function taskRepositoryContract(make: () => TaskRepository) {
  it('distingue ausência de tarefa e conclusão pendente', async () => {
    const repo = make()
    const task = sample()
    expect(await repo.findById(task.id)).toBeNull()
    expect(await repo.markCompleted(task.id, new Date())).toBeNull()
    expect(await repo.insert(task)).toBe(true)
    expect(await repo.findById(task.id)).toEqual(task)
  })

  it('aceita uma única inserção concorrente e preserva o título', async () => {
    const repo = make()
    const task = sample()
    const results = await Promise.all([repo.insert(task), repo.insert(task)])
    expect(results.filter(Boolean)).toHaveLength(1)
    expect(await repo.insert({ ...task, title: 'Outra' })).toBe(false)
    expect(await repo.findById(task.id)).toEqual(task)
  })

  it('lista as tarefas mais recentes, desempatando por ID decrescente e aplicando o limite', async () => {
    const repo = make()

    const taskAt = (suffix: number, date: string) =>
      newTask(
        { id: `00000000-0000-4000-8000-00000000000${suffix}`, title: `Proposta ${suffix}` },
        new Date(date),
      )

    const previous = taskAt(3, '2099-01-01T00:00:00Z')
    const lowerId = taskAt(1, '2099-01-02T00:00:00Z')
    const higherId = taskAt(2, '2099-01-02T00:00:00Z')

    for (const task of [previous, lowerId, higherId]) {
      await repo.insert(task)
    }

    expect(await repo.listRecent(2)).toEqual([higherId, lowerId])
  })

  it('mantém a primeira data de conclusão', async () => {
    const repo = make()
    const task = sample()
    const first = new Date('2026-05-01T10:20:30.123Z')
    await repo.insert(task)
    expect(await repo.markCompleted(task.id, first)).toEqual({ ...task, completedAt: first })
    await repo.markCompleted(task.id, new Date(first.getTime() + 1000))
    expect((await repo.findById(task.id))?.completedAt).toEqual(first)
  })
}
