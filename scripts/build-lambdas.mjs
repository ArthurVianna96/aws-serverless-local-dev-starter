import { build } from 'esbuild'

// O SAM carrega os dois handlers a partir do mesmo CodeUri.
await build({
  entryPoints: {
    api: 'apps/api/src/entrypoints/lambda.ts',
    worker: 'apps/workers/src/tasks/lambda.ts',
  },
  bundle: true,
  platform: 'node',
  target: 'node24',
  logLevel: 'info',
  format: 'cjs',
  outdir: 'dist',
  outExtension: { '.js': '.cjs' },
  external: ['pg-native'],
})
