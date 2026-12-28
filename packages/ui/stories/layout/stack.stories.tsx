import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { Checkbox } from '../../src/components/checkbox'
import { Stack } from '../../src/components/layout'

const meta = {
  title: 'Layout/Stack',
  component: Stack,
  args: { direction: 'column', gap: 'sm' },
  argTypes: {
    direction: { control: 'radio', options: ['column', 'row'] },
    gap: { control: 'select', options: ['none', 'xs', 'sm', 'md', 'lg', 'xl'] },
  },
  parameters: {
    docs: {
      description: {
        component:
          'Distribui os filhos em uma coluna ou linha. Por padrão, uma linha quebra quando faltar espaço. Ajuste gap, align e justify para mudar o espaçamento e o alinhamento.',
      },
    },
    documentation: {
      source: 'src/components/layout.tsx',
      exports: ['Stack'],
      states: ['Coluna', 'Linha com quebra'],
    },
  },
  render: (args) => (
    <fieldset className="min-w-0 max-w-sm">
      <legend className="mb-3 text-lg font-semibold tracking-tight">Incluir na exportação</legend>
      <Stack {...args}>
        <Checkbox label="Capa" defaultChecked />
        <Checkbox label="Sumário" defaultChecked />
        <Checkbox label="Comentários" />
        <Checkbox label="Histórico de revisões" />
      </Stack>
    </fieldset>
  ),
} satisfies Meta<typeof Stack>

export default meta

type Story = StoryObj<typeof meta>

export const Coluna: Story = {
  play: async ({ canvas, userEvent }) => {
    const cover = canvas.getByRole('checkbox', { name: 'Capa' })
    const index = canvas.getByRole('checkbox', { name: 'Sumário' })

    await expect(index.getBoundingClientRect().top).toBeGreaterThan(cover.getBoundingClientRect().bottom)
    await userEvent.click(cover)
    await userEvent.keyboard('[Space]')
    await userEvent.tab()
    await expect(index).toHaveFocus()
  },
}

export const LinhaComQuebra: Story = {
  name: 'Linha com quebra',
  args: { direction: 'row', gap: 'md' },
}
