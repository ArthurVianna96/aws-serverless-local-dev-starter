import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { Notice } from '../../src/components/notice'

const meta = {
  title: 'Componentes/Feedback/Notice',
  component: Notice,
  args: { children: 'Os dados desta demonstração duram até você recarregar a página.' },
  parameters: {
    docs: {
      description: {
        component:
          'Use status para uma atualização rotineira e alert apenas para erros que precisam de atenção.',
      },
    },
    documentation: {
      source: 'src/components/notice.tsx',
      exports: ['Notice'],
      states: ['Informação', 'Sucesso', 'Erro'],
    },
  },
} satisfies Meta<typeof Notice>

export default meta

type Story = StoryObj<typeof meta>

export const Informacao: Story = { name: 'Informação' }

export const Sucesso: Story = { args: { tone: 'success', children: 'Alterações salvas.' } }

export const Erro: Story = {
  args: { tone: 'error', children: 'Não foi possível salvar. Confira a conexão e tente novamente.' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('alert')).toHaveTextContent('Não foi possível salvar')
  },
}
