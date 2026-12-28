import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { Grid } from '../../src/components/layout'
import { Publication, publications } from './publications'

const meta = {
  title: 'Layout/Grid',
  component: Grid,
  args: { minItemWidth: 256, gap: 'md' },
  argTypes: {
    minItemWidth: { control: { type: 'range', min: 160, max: 480, step: 8 } },
    gap: { control: 'select', options: ['none', 'xs', 'sm', 'md', 'lg', 'xl'] },
  },
  parameters: {
    docs: {
      description: {
        component:
          'A grade calcula quantas colunas cabem no espaço disponível. Mude minItemWidth em pixels ou reduza a largura do painel para ver a redistribuição.',
      },
      story: { height: '560px' },
    },
    documentation: {
      source: 'src/components/layout.tsx',
      exports: ['Grid'],
      states: ['Responsiva', 'Painel estreito'],
    },
  },
  render: (args) => (
    <Grid {...args}>
      {publications.map((item) => (
        <Publication key={item.title} item={item} />
      ))}
    </Grid>
  ),
} satisfies Meta<typeof Grid>

export default meta

type Story = StoryObj<typeof meta>

export const Responsiva: Story = {}

export const PainelEstreito: Story = {
  name: 'Painel estreito',
  args: { minItemWidth: 400 },
  decorators: [
    (Story) => (
      <div className="max-w-xs">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvas, canvasElement }) => {
    const [first, second] = canvas.getAllByRole('article')

    await expect(second.getBoundingClientRect().top).toBeGreaterThan(
      first.getBoundingClientRect().bottom,
    )
    await expect(canvasElement.scrollWidth).toBeLessThanOrEqual(canvasElement.clientWidth)
  },
}
