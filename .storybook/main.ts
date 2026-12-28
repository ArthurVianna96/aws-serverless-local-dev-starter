import { fileURLToPath } from 'node:url'
import type { StorybookConfig } from '@storybook/react-vite'

export default {
  stories: ['../packages/ui/stories/**/*.stories.tsx', '../apps/web/stories/**/*.stories.tsx'],
  framework: {
    name: '@storybook/react-vite',
    options: {
      builder: { viteConfigPath: fileURLToPath(new URL('./vite.config.ts', import.meta.url)) },
    },
  },
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y', '@storybook/addon-vitest'],
  features: { backgrounds: false },
  core: { disableTelemetry: true },
} satisfies StorybookConfig
