import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { Skeleton } from '../../src/components/skeleton'

const meta = {
  title: 'Componentes/Feedback/Skeleton',
  component: Skeleton,
  args: { label: 'Carregando tarefas', rows: 3 },
  argTypes: { rows: { control: { type: 'range', min: 1, max: 8 } } },
  parameters: {
    docs: {
      description: {
        component:
          'Uma região de status anuncia o carregamento. O indicador respeita a preferência por movimento reduzido.',
      },
    },
    documentation: {
      source: 'src/components/skeleton.tsx',
      exports: ['Skeleton'],
      states: ['Carregando'],
    },
  },
} satisfies Meta<typeof Skeleton>

export default meta

type Story = StoryObj<typeof meta>

export const Carregando: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('Carregando tarefas')
  },
}
