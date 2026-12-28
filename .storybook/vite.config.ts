import tailwind from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import type { UserConfig } from 'vite'

export default {
  plugins: [react(), tailwind()],
  resolve: { dedupe: ['react', 'react-dom'] },
  envDir: false,
  envPrefix: 'STORYBOOK_',
  server: { host: '127.0.0.1' },
} satisfies UserConfig
