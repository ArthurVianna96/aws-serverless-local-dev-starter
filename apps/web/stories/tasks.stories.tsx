import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { expect, waitFor } from 'storybook/test'
import { prototypeTasks } from '../src/prototype'
import { TaskScreen } from '../src/task-screen'

type Scene = 'populated' | 'empty' | 'loading' | 'error' | 'retry'

function Scenario({ scene }: { scene: Scene }) {
  const [client] = useState(() => {
    let attempts = 0

    return prototypeTasks({
      empty: scene === 'empty',
      delay: () => (scene === 'loading' ? 6000 : 50),
      shouldFail: () => scene === 'error' || (scene === 'retry' && attempts++ === 0),
    })
  })

  return <TaskScreen client={client} prototype />
}

const meta = {
  title: 'Telas/Tarefas',
  component: Scenario,
  parameters: { layout: 'fullscreen', docs: { story: { height: '620px' } } },
  render: ({ scene }) => <Scenario key={scene} scene={scene} />,
} satisfies Meta<typeof Scenario>

export default meta

type Story = StoryObj<typeof meta>

export const Preenchida: Story = {
  args: { scene: 'populated' },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('Revisar a proposta de integração')).toBeVisible()
  },
}

export const Vazia: Story = {
  args: { scene: 'empty' },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('Sua lista está vazia')).toBeVisible()
  },
}

export const Carregando: Story = {
  args: { scene: 'loading' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('Carregando tarefas')
  },
}

export const Indisponivel: Story = {
  name: 'Indisponível',
  args: { scene: 'error' },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('alert')).toHaveTextContent('Não foi possível carregar')
  },
}

export const RecuperarAposFalha: Story = {
  name: 'Recuperar após falha',
  args: { scene: 'retry' },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Tentar novamente' }))
    await expect(await canvas.findByText('Revisar a proposta de integração')).toBeVisible()
    await expect(canvas.queryByRole('alert')).not.toBeInTheDocument()
  },
}

export const CriarEConcluir: Story = {
  name: 'Criar e concluir',
  args: { scene: 'empty' },
  play: async ({ canvas, userEvent }) => {
    await canvas.findByText('Sua lista está vazia')
    const title = 'Testar o novo cadastro'
    const input = canvas.getByRole('textbox', { name: 'Nova tarefa' })
    await userEvent.type(input, '   {Enter}')
    await expect(canvas.getByRole('alert')).toBeVisible()
    await userEvent.clear(input)
    await userEvent.type(input, title)
    await userEvent.click(canvas.getByRole('button', { name: 'Adicionar' }))
    const label = { name: `Concluir ${title}` }
    await userEvent.click(await canvas.findByRole('button', label))

    await waitFor(() => expect(canvas.queryByRole('button', label)).not.toBeInTheDocument())

    await userEvent.click(canvas.getByRole('button', { name: 'Pendentes' }))
    await expect(canvas.getByText('Tudo em dia')).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Concluídas' }))
    await expect(canvas.getByText(title)).toBeVisible()
  },
}
