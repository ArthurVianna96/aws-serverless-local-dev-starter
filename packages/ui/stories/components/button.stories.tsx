import type { Meta, StoryObj } from '@storybook/react-vite'
import { Plus } from 'lucide-react'
import { expect, fn } from 'storybook/test'
import { Button } from '../../src/components/button'

const meta = {
  title: 'Componentes/Ações/Button',
  component: Button,
  args: { children: 'Criar tarefa', onClick: fn(), loading: false },
  argTypes: {
    variant: { control: 'select', options: ['primary', 'secondary', 'ghost'] },
    size: { control: 'select', options: ['default', 'sm', 'icon'] },
    loadingLabel: { description: 'Texto mostrado durante o envio.' },
  },
  parameters: {
    docs: {
      description: {
        component:
          'Use para uma ação. Para enviar um formulário, defina type="submit". Botões que exibem só um ícone precisam de um nome acessível.',
      },
    },
    documentation: {
      source: 'src/components/button.tsx',
      exports: ['Button'],
      states: ['Pronto', 'Enviando', 'Secundário', 'Ícone'],
    },
  },
} satisfies Meta<typeof Button>

export default meta

type Story = StoryObj<typeof meta>

export const Pronto: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button'))
    await expect(args.onClick).toHaveBeenCalledOnce()
  },
}

export const Enviando: Story = {
  args: { loading: true, loadingLabel: 'Criando tarefa…' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Criando tarefa…' })).toBeDisabled()
  },
}

export const Secundario: Story = {
  name: 'Secundário',
  args: { children: 'Cancelar', variant: 'secondary' },
}

export const Icone: Story = {
  name: 'Ícone',
  args: { size: 'icon', children: <Plus aria-hidden="true" size={18} />, 'aria-label': 'Criar tarefa' },
}
