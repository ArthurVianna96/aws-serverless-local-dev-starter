import '@starter/ui/styles/index.css'
import { applyTheme, clearTheme, themes } from '@starter/ui/theme'
import type { Preview } from '@storybook/react-vite'

export default {
  tags: ['autodocs'],
  globalTypes: {
    theme: {
      description: 'Tema',
      toolbar: { icon: 'paintbrush', dynamicTitle: true, items: [...themes] },
    },
  },
  initialGlobals: { theme: 'light' },
  beforeEach: () => () => clearTheme(document.documentElement),
  decorators: [
    (Story, { globals }) => {
      const active = themes.find((t) => t.value === globals.theme) ?? themes[0]

      document.documentElement.lang = 'pt-BR'
      applyTheme(document.documentElement, active.value)

      return <Story />
    },
  ],
  afterEach: async ({ globals }) => {
    if (document.documentElement.dataset.theme !== globals.theme) {
      throw new Error('Tema inesperado')
    }
  },
  parameters: {
    options: {
      storySort: { order: ['Fundamentos', 'Layout', 'Componentes', 'Telas', 'Laboratório'] },
    },
    layout: 'padded',
    a11y: { test: 'error' },
    controls: { expanded: true },
    docs: { story: { inline: false, height: '400px' } },
  },
} satisfies Preview
