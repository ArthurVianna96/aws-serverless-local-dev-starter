import { build } from 'esbuild'

// Inclui o TypeScript dos workspaces e mantém os pacotes de terceiros em node_modules.
await build({
  entryPoints: [process.argv[2]],
  platform: 'node',
  target: 'node24',
  bundle: true,
  format: 'esm',
  outdir: 'dist',
  outExtension: { '.js': '.mjs' },
  logLevel: 'info',
  plugins: [
    {
      name: 'workspaces',
      setup(builder) {
        builder.onResolve({ filter: /^[a-z@]/ }, ({ path }) => {
          if (!path.startsWith('@starter/')) {
            return { path, external: true }
          }
        })
      },
    },
  ],
})
