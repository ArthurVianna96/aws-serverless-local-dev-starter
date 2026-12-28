import type { Meta, StoryObj } from '@storybook/react-vite'
import { Badge } from '../../src/components/badge'

const meta = {
  title: 'Componentes/Indicadores/Badge',
  component: Badge,
  args: { children: 'Em espera' },
  parameters: {
    docs: {
      description: {
        component: 'Use um texto curto para identificar o estado, sem depender apenas da cor.',
      },
    },
    documentation: {
      source: 'src/components/badge.tsx',
      exports: ['Badge'],
      states: ['Neutro', 'Destaque', 'Sucesso'],
    },
  },
} satisfies Meta<typeof Badge>

export default meta

type Story = StoryObj<typeof meta>

export const Neutro: Story = {}

export const Destaque: Story = { args: { children: 'Em revisão', tone: 'accent' } }

export const Sucesso: Story = { args: { children: 'Concluída', tone: 'success' } }
