import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { TextField } from '../../src/components/text-field'

const meta = {
  title: 'Componentes/Formulários/TextField',
  component: TextField,
  args: { label: 'Título', placeholder: 'Revisar proposta', hint: 'Até 160 caracteres.' },
  parameters: {
    docs: {
      description: {
        component:
          'O rótulo e a mensagem pertencem ao campo. O erro substitui a dica e é anunciado por leitores de tela.',
      },
    },
    documentation: {
      source: 'src/components/text-field.tsx',
      exports: ['TextField'],
      states: ['Vazio', 'Inválido'],
    },
  },
  decorators: [
    (Story) => (
      <div className="max-w-md">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof TextField>

export default meta

type Story = StoryObj<typeof meta>

export const Vazio: Story = {
  play: async ({ canvas, userEvent }) => {
    const field = canvas.getByRole('textbox', { name: 'Título' })
    await userEvent.type(field, 'Enviar minuta')
    await expect(field).toHaveValue('Enviar minuta')
    await expect(field).toHaveAccessibleDescription('Até 160 caracteres.')
  },
}

export const Invalido: Story = {
  name: 'Inválido',
  args: { error: 'Informe o título.' },
  play: async ({ canvas }) => {
    const field = canvas.getByRole('textbox')
    await expect(field).toBeInvalid()
    await expect(field).toHaveAccessibleDescription('Informe o título.')
  },
}
