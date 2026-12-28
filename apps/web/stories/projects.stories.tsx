import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { expect } from 'storybook/test'
import { prototypeTasks } from '../src/prototype'
import { TaskScreen } from '../src/task-screen'

function ProjectScenario({ loseResponse }: { loseResponse: boolean }) {
  const [client] = useState(() => {
    const api = prototypeTasks({ delay: () => 30 })

    const createProject = api.createProject
    let pending = loseResponse

    api.createProject = async (input) => {
      const project = await createProject(input)

      if (pending) {
        pending = false

        throw new Error('A resposta se perdeu após a gravação.')
      }

      return project
    }

    return api
  })

  return <TaskScreen client={client} prototype />
}

const meta = {
  title: 'Telas/Projetos',
  component: ProjectScenario,
  parameters: { layout: 'fullscreen', docs: { story: { height: '740px' } } },
  render: ({ loseResponse }) => (
    <ProjectScenario key={String(loseResponse)} loseResponse={loseResponse} />
  ),
} satisfies Meta<typeof ProjectScenario>

export default meta

type Story = StoryObj<typeof meta>

export const CriarEFiltrar: Story = {
  args: { loseResponse: false },
  play: async ({ canvas, userEvent }) => {
    const other = 'Revisar a proposta de integração'
    await canvas.findByText(other)
    await userEvent.click(canvas.getByRole('button', { name: 'Novo projeto' }))
    await userEvent.type(canvas.getByRole('textbox', { name: 'Nome do projeto' }), 'Site')
    await userEvent.type(canvas.getByRole('textbox', { name: 'Tarefa 1' }), 'Revisar textos')
    const add = canvas.getByRole('button', { name: 'Adicionar tarefa' })
    await userEvent.click(add)
    await userEvent.click(add)
    await userEvent.type(canvas.getByRole('textbox', { name: 'Tarefa 3' }), 'Publicar site')
    await userEvent.click(canvas.getByRole('button', { name: 'Remover tarefa 2' }))
    await userEvent.click(canvas.getByRole('button', { name: 'Criar projeto' }))
    await expect(await canvas.findByText('Publicar site')).toBeVisible()
    await expect(canvas.getByText('Revisar textos')).toBeVisible()
    await expect(canvas.queryByText(other)).not.toBeInTheDocument()

    const filter = canvas.getByRole('combobox', { name: 'Filtrar por projeto' })
    await expect(filter).toHaveDisplayValue('Site')
    await userEvent.selectOptions(filter, 'Todos os projetos')
    await expect(await canvas.findByText(other)).toBeVisible()
    await expect(canvas.getByText('Publicar site')).toBeVisible()
  },
}

export const Reenviar: Story = {
  name: 'Reenviar após perder a resposta',
  args: { loseResponse: true },
  play: async ({ canvas, userEvent }) => {
    await canvas.findByText('Revisar a proposta de integração')
    await userEvent.click(canvas.getByRole('button', { name: 'Novo projeto' }))
    await userEvent.type(canvas.getByRole('textbox', { name: 'Nome do projeto' }), 'Entrega')
    const title = canvas.getByRole('textbox', { name: 'Tarefa 1' })
    await userEvent.type(title, 'Enviar pedido')
    const save = canvas.getByRole('button', { name: 'Criar projeto' })
    await userEvent.click(save)
    await expect(await canvas.findByRole('alert')).toHaveTextContent('Não foi possível criar')
    await expect(title).toHaveValue('Enviar pedido')
    await userEvent.click(save)
    await expect(await canvas.findByText('Enviar pedido')).toBeVisible()
    await expect(canvas.getAllByRole('option', { name: 'Entrega' })).toHaveLength(1)
    await expect(canvas.getAllByRole('listitem')).toHaveLength(1)
  },
}
