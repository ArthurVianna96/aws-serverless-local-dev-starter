import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from '../../src/components/button'
import { EmptyState } from '../../src/components/empty-state'

const meta = {
  title: 'Componentes/Feedback/EmptyState',
  component: EmptyState,
  args: { title: 'Nenhuma tarefa pendente', description: 'Novas tarefas vão aparecer aqui.' },
  argTypes: { action: { control: false } },
  parameters: {
    docs: {
      description: {
        component:
          'Explique por que a lista está vazia. Ofereça uma ação quando houver algo que a pessoa possa fazer.',
      },
    },
    documentation: {
      source: 'src/components/empty-state.tsx',
      exports: ['EmptyState'],
      states: ['Sem pendências', 'Busca vazia'],
    },
  },
} satisfies Meta<typeof EmptyState>

export default meta

type Story = StoryObj<typeof meta>

export const SemPendencias: Story = { name: 'Sem pendências' }

export const BuscaVazia: Story = {
  args: {
    title: 'Nenhum resultado',
    description: 'Tente uma palavra diferente ou remova os filtros.',
    action: <Button variant="secondary">Remover filtros</Button>,
  },
}
