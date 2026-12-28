import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'

test('separa blocos e preserva os comentários ao formatar duas vezes', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'starter-format-'))

  t.after(() => rmSync(dir, { recursive: true }))

  const file = join(dir, 'example.ts')
  writeFileSync(
    file,
    `export function check(ok:boolean){if(ok) return 1;else return 0}
// Exemplo
export class Counter{start(){} stop(){}}
export const value=1
export const next=2`,
  )
  const expected = `export function check(ok: boolean) {
  if (ok) {
    return 1
  } else {
    return 0
  }
}

// Exemplo
export class Counter {
  start() {}

  stop() {}
}

export const value = 1

export const next = 2
`

  for (let run = 0; run < 2; run++) {
    execFileSync(process.execPath, ['scripts/biome/format.mjs', file])
    assert.equal(readFileSync(file, 'utf8'), expected)
  }
})
