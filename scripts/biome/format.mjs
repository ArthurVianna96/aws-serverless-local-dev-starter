import { spawnSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const biome = fileURLToPath(import.meta.resolve('@biomejs/biome/bin/biome'))
const paths = process.argv.length > 2 ? process.argv.slice(2) : ['.']
const report = spawnSync(
  process.execPath,
  [biome, 'check', '--write', '--reporter=json', '--max-diagnostics=none', ...paths],
  { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 },
)

if (!report.stdout || report.error) {
  throw report.error ?? new Error(report.stderr)
}

// As posições do relatório já refletem as chaves e a indentação aplicadas pelo Biome.
const files = new Map()

for (const { category, message, location } of JSON.parse(report.stdout).diagnostics) {
  if (category !== 'plugin' || message !== 'Separe os blocos com uma linha em branco.') {
    continue
  }

  const { path, start } = location
  const lines = files.get(path) ?? readFileSync(path, 'utf8').split('\n')
  const index = start.line - 1

  if (!lines[index].slice(0, start.column - 1).trim() && lines[index - 1]?.trim()) {
    lines[index] = `\n${lines[index]}`
    files.set(path, lines)
  }
}

for (const [path, lines] of files) {
  writeFileSync(path, lines.join('\n'))
}

const result = spawnSync(process.execPath, [biome, 'check', ...paths], { stdio: 'inherit' })
process.exitCode = result.status ?? 1
