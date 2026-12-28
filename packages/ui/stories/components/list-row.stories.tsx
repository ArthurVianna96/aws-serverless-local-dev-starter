import type { Meta, StoryObj } from '@storybook/react-vite'
import { Badge } from '../../src/components/badge'
import { Checkbox } from '../../src/components/checkbox'
import { ListRow } from '../../src/components/list-row'

const meta = {
  title: 'Componentes/Listas/ListRow',
  component: ListRow,
  args: { title: 'Revisar proposta', description: 'Atualizada hoje às 09h30' },
  argTypes: { leading: { control: false }, action: { control: false } },
  decorators: [
    (Story) => (
      <div className="max-w-xl overflow-hidden rounded-xl border border-line">
        <Story />
      </div>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'A tela escolhe a ação, o conteúdo auxiliar e a semântica da coleção. Envolva cada linha em li quando ela fizer parte de uma lista.',
      },
    },
    documentation: {
      source: 'src/components/list-row.tsx',
      exports: ['ListRow'],
      states: ['Pendente', 'Concluída', 'Título longo'],
    },
  },
} satisfies Meta<typeof ListRow>

export default meta

type Story = StoryObj<typeof meta>

export const Pendente: Story = {
  args: {
    leading: <Checkbox label="Selecionar proposta" hideLabel />,
    action: <Badge tone="accent">Pendente</Badge>,
  },
}

export const Concluida: Story = {
  name: 'Concluída',
  args: { completed: true, action: <Badge tone="success">Concluída</Badge> },
}

export const TituloLongo: Story = {
  name: 'Título longo',
  args: {
    title:
      'Validar o cronograma das próximas entregas com a equipe e confirmar a disponibilidade dos responsáveis.',
  },
}
