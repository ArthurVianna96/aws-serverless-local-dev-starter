import type { Meta, StoryObj } from '@storybook/react-vite'
import { BookOpen } from 'lucide-react'
import { expect } from 'storybook/test'
import { Container, Stack } from '../../src/components/layout'

const meta = {
  title: 'Layout/Container',
  component: Container,
  args: { size: 'sm' },
  argTypes: {
    size: { control: 'radio', options: ['sm', 'md', 'lg', 'full'] },
  },
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'Centraliza o conteúdo e mantém as margens laterais. Use sm para leitura, md para listas, lg para páginas amplas e full para ocupar toda a largura.',
      },
    },
    documentation: {
      source: 'src/components/layout.tsx',
      exports: ['Container'],
      states: ['Leitura', 'Largura total'],
    },
  },
  render: (args) => (
    <Container {...args} className="py-8">
      <article className="border-y border-line py-6">
        <Stack>
          <Stack direction="row" gap="sm" className="text-sm font-medium text-primary">
            <BookOpen size={16} aria-hidden /> Manual de redação
          </Stack>
          <h2 className="text-3xl font-semibold tracking-tight">Como escrever um título</h2>
          <p className="leading-7 text-muted">
            Comece pelo verbo e diga o que precisa acontecer. Quem lê "Revisar a proposta até sexta" já
            sabe qual documento abrir e quando entregar a revisão.
          </p>
        </Stack>
      </article>
    </Container>
  ),
} satisfies Meta<typeof Container>

export default meta

type Story = StoryObj<typeof meta>

export const Leitura: Story = {
  play: async ({ canvas, canvasElement }) => {
    const article = canvas.getByRole('article').getBoundingClientRect()
    const parent = canvasElement.getBoundingClientRect()

    await expect(article.left - parent.left).toBeCloseTo(parent.right - article.right, 0)
    await expect(article.width).toBeLessThanOrEqual(560)
  },
}

export const LarguraTotal: Story = {
  name: 'Largura total',
  args: { size: 'full' },
}
