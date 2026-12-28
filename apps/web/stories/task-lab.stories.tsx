import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, waitFor } from 'storybook/test'
import { Lab } from './task-lab'

const meta = {
  title: 'Laboratório/Tarefas',
  component: Lab,
  parameters: { layout: 'fullscreen', docs: { story: { height: '620px' } } },
  args: { initialDelay: 200 },
  argTypes: {
    initialDelay: {
      name: 'Latência inicial (ms)',
      control: { type: 'range', min: 0, max: 3000, step: 50 },
    },
  },
} satisfies Meta<typeof Lab>

export default meta

type Story = StoryObj<typeof meta>

export const Interativo: Story = {}

export const FalhaDeCriacao: Story = {
  name: 'Falha e reenvio',
  args: { initialDelay: 50 },
  play: async ({ canvas, userEvent }) => {
    await canvas.findByText('Revisar a proposta de integração')
    await userEvent.click(canvas.getByRole('checkbox', { name: 'Falhar na próxima resposta' }))
    const input = canvas.getByRole('textbox', { name: 'Nova tarefa' })
    const title = 'Enviar o relatório semanal'
    await userEvent.type(input, title)
    const submit = canvas.getByRole('button', { name: 'Adicionar' })
    await userEvent.click(submit)
    await expect(await canvas.findByRole('alert')).toHaveTextContent('Não foi possível confirmar')
    await expect(input).toHaveValue(title)
    await userEvent.click(submit)
    await expect(await canvas.findByText(title)).toBeVisible()

    await waitFor(() => expect(canvas.queryByRole('alert')).not.toBeInTheDocument())

    const calls = canvas.getAllByText('POST /api/tasks')
    await expect(calls).toHaveLength(2)

    for (const call of calls) {
      await userEvent.click(call)
    }

    const requests = canvas
      .getAllByText(/"request": \{/)
      .map((item) => JSON.parse(item.textContent ?? '').request)

    await expect(requests).toHaveLength(2)
    await expect(requests[0]).toEqual(requests[1])
  },
}
