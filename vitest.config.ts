import { fileURLToPath } from 'node:url'
import { themes } from '@starter/ui/theme'
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin'
import { playwright } from '@vitest/browser-playwright'
import { defineConfig, mergeConfig } from 'vitest/config'
import config from './.storybook/vite.config.ts'

// O painel do addon atribui o mesmo nome a todos os projetos do catálogo.
const testThemes = process.env.VITEST_STORYBOOK === 'true' ? [themes[0]] : themes

export default mergeConfig(
  config,
  defineConfig({
    optimizeDeps: { force: true },
    test: {
      maxWorkers: 2,
      testTimeout: 15000,
      projects: testThemes.map(({ value }) => ({
        extends: true as const,
        plugins: [
          storybookTest({
            storybookUrl: 'http://127.0.0.1:6006',
            configDir: fileURLToPath(new URL('./.storybook', import.meta.url)),
            initialGlobals: { theme: value },
          }),
        ],
        test: {
          name: `stories-${value}`,
          browser: {
            enabled: true,
            headless: true,
            provider: playwright({ contextOptions: { timezoneId: 'America/Sao_Paulo' } }),
            instances: [{ browser: 'chromium' }],
          },
        },
      })),
    },
  }),
)
