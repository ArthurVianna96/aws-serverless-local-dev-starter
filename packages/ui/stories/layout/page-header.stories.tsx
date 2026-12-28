import type { Meta, StoryObj } from '@storybook/react-vite'
import { Bell, BellRing } from 'lucide-react'
import { useState } from 'react'
import { expect } from 'storybook/test'
import { Button } from '../../src/components/button'
import { PageHeader } from '../../src/components/page-header'

function FollowButton() {
  const [following, setFollowing] = useState(false)
  const Icon = following ? BellRing : Bell

  return (
    <Button
      variant={following ? 'secondary' : 'primary'}
      aria-pressed={following}
      onClick={() => setFollowing(!following)}
    >
      <Icon size={16} aria-hidden />
      Acompanhar
    </Button>
  )
}

const meta = {
  title: 'Layout/PageHeader',
  component: PageHeader,
  args: {
    title: 'Guia de marca',
    eyebrow: 'Design editorial',
    description: 'Versão 3.2 · Atualizada em 12 de março',
  },
  argTypes: {
    eyebrow: { control: 'text' },
    description: { control: 'text' },
    trailing: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          'Use uma vez dentro do conteúdo principal. O título é um h1. A ação ou o indicador em trailing passa para a linha seguinte quando o espaço acaba.',
      },
    },
    documentation: {
      source: 'src/components/page-header.tsx',
      exports: ['PageHeader'],
      states: ['Com ação', 'Título longo'],
    },
  },
} satisfies Meta<typeof PageHeader>

export default meta

type Story = StoryObj<typeof meta>

export const ComAcao: Story = {
  name: 'Com ação',
  args: { trailing: <FollowButton /> },
  play: async ({ canvas, userEvent }) => {
    const follow = canvas.getByRole('button', { name: 'Acompanhar' })

    await userEvent.click(follow)
    await expect(follow).toHaveAttribute('aria-pressed', 'true')
  },
}

export const TituloLongo: Story = {
  name: 'Título longo',
  args: { title: 'Diretrizes para aplicar a marca em publicações digitais', trailing: <FollowButton /> },
  decorators: [
    (Story) => (
      <div className="max-w-sm">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvas }) => {
    const heading = canvas.getByRole('heading', { level: 1 })
    const button = canvas.getByRole('button')

    await expect(button.getBoundingClientRect().top).toBeGreaterThan(
      heading.getBoundingClientRect().bottom,
    )
  },
}
