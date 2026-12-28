import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { Badge } from '../../src/components/badge'
import { Button } from '../../src/components/button'
import { themes } from '../../src/theme'

const meta = {
  title: 'Fundamentos/Cores e temas',
  parameters: {
    docs: {
      description: {
        component:
          'As variáveis semânticas ficam em styles/index.css. Alterne o tema na barra de ferramentas para inspecionar os pares de cores.',
      },
    },
  },
} satisfies Meta

export default meta

type Story = StoryObj<typeof meta>

const samples = [
  ['--surface', '--text', 'Conteúdo', 'bg-surface text-foreground'],
  ['--surface-muted', '--muted', 'Apoio', 'bg-surface-muted text-muted'],
  ['--primary', '--on-primary', 'Ação', 'bg-primary text-on-primary'],
  ['--accent', '--primary', 'Destaque', 'bg-accent text-primary'],
  ['--success-bg', '--success', 'Sucesso', 'bg-success-bg text-success'],
  ['--danger-bg', '--danger', 'Erro', 'bg-danger-bg text-danger'],
] as const

export const Paleta: Story = {
  render: () => (
    <section className="grid gap-4">
      <h2 className="text-xl font-semibold">Pares de cores</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {samples.map(([background, foreground, label, colors]) => (
          <div key={background} className={`grid gap-5 rounded-xl p-5 ${colors}`}>
            <strong>{label}</strong>
            <code className="text-xs">
              {foreground} / {background}
            </code>
          </div>
        ))}
      </div>
    </section>
  ),
  play: async ({ canvasElement, globals }) => {
    await expect(canvasElement.ownerDocument.documentElement).toHaveAttribute(
      'data-theme',
      globals.theme,
    )
  },
}

export const Comparacao: Story = {
  name: 'Comparação',
  render: () => (
    <div className="grid gap-4 lg:grid-cols-3">
      {themes.map(({ value, title }) => (
        <section
          key={value}
          data-theme={value}
          className="grid gap-5 rounded-2xl border border-line bg-surface p-5 text-foreground"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">{title}</h2>
            <Badge tone="success">Salvo</Badge>
          </div>
          <p className="text-sm text-muted">Revisar proposta antes da reunião.</p>
          <Button>Adicionar tarefa</Button>
        </section>
      ))}
    </div>
  ),
}
