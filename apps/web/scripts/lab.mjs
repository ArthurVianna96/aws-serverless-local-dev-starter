import { mkdir, writeFile } from 'node:fs/promises'
import { build } from 'vite'

// Empacota o mesmo laboratório do Storybook em um HTML portátil para revisão.
const result = await build({
  define: { 'process.env.NODE_ENV': '"production"' },
  build: {
    write: false,
    cssCodeSplit: false,
    assetsInlineLimit: Infinity,
    lib: { entry: 'stories/standalone.tsx', name: 'TaskLab', formats: ['iife'] },
  },
})
const files = (Array.isArray(result) ? result[0] : result).output

const css = files.find((file) => file.fileName.endsWith('.css'))?.source

const js = files.find((file) => file.type === 'chunk')?.code

if (!css || !js) {
  throw Error('Build incompleto.')
}

const page = `<!doctype html><html lang="pt-BR" data-theme="light"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Laboratório de tarefas</title><style>${css}</style>
<body><div id="root"></div><script>${js.replaceAll('</script', '<\\/script')}</script></body></html>`
await mkdir('dist', { recursive: true })
await writeFile('dist/laboratorio-ui.html', page)
