import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { Checkbox } from '../../src/components/checkbox'

const meta = {
  title: 'Componentes/Formulários/Checkbox',
  component: Checkbox,
  args: { label: 'Mostrar itens concluídos' },
  parameters: {
    docs: {
      description: {
        component:
          'Preserva o comportamento do checkbox nativo. O rótulo continua acessível quando oculto visualmente.',
      },
    },
    documentation: {
      source: 'src/components/checkbox.tsx',
      exports: ['Checkbox'],
      states: ['Selecionável', 'Bloqueado'],
    },
  },
} satisfies Meta<typeof Checkbox>

export default meta

type Story = StoryObj<typeof meta>

export const Selecionavel: Story = {
  name: 'Selecionável',
  play: async ({ canvas, userEvent }) => {
    const checkbox = canvas.getByRole('checkbox', { name: 'Mostrar itens concluídos' })
    await userEvent.click(checkbox)
    await expect(checkbox).toBeChecked()
    await userEvent.keyboard('[Space]')
    await expect(checkbox).not.toBeChecked()
  },
}

export const Bloqueado: Story = { args: { defaultChecked: true, disabled: true } }
