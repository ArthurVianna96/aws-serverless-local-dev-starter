import assert from 'node:assert/strict'
import { globSync, readFileSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { test } from 'node:test'
import ts from 'typescript'

const transport =
  /^(?:@fastify\/|fastify(?:-|\/|$)|openapi-types(?:\/|$)|(?:@types\/)?aws-lambda(?:\/|$))/

const persistence = /^(?:@starter\/database|drizzle-orm|pg)(?:\/|$)/

for (const app of ['api', 'workers']) {
  test(`O app ${app} usa os serviços públicos e não importa a persistência`, () => {
    const root = join('apps', app)
    const { dependencies } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))

    for (const name of Object.keys(dependencies)) {
      assert.doesNotMatch(name, persistence)
    }

    for (const file of globSync(['src/**/*.ts', 'scripts/**/*.ts'], { cwd: root })) {
      const path = join(root, file)
      const { importedFiles } = ts.preProcessFile(readFileSync(path, 'utf8'))

      for (const { fileName: source } of importedFiles) {
        const message = `${path} importa ${source}`
        assert.doesNotMatch(source, persistence, message)
        assert.doesNotMatch(source, /^@starter\/(?:features|workflows)\/[^/]+\//, message)

        if (source.startsWith('.')) {
          const target = resolve(dirname(path), source)
          assert.notEqual(relative(root, target).split(sep)[0], '..', message)
        }
      }
    }
  })
}

for (const layer of ['features', 'workflows']) {
  test(`O pacote ${layer} não depende de Fastify ou Lambda`, () => {
    const path = join('packages', layer, 'package.json')
    const { dependencies, devDependencies, peerDependencies } = JSON.parse(readFileSync(path, 'utf8'))

    for (const name of Object.keys({ ...dependencies, ...devDependencies, ...peerDependencies })) {
      assert.doesNotMatch(name, transport, `${path} declara ${name}`)
    }
  })

  test(`Imports de ${layer} respeitam os limites entre funcionalidades`, () => {
    const root = join('packages', layer, 'src')

    for (const file of globSync('**/*.ts', { cwd: root })) {
      const path = join(root, file)
      const parts = file.split(sep)
      const scope = join(root, parts[0])
      const domain = parts.includes('domain')
      const adapter = layer === 'features' && parts[1] === 'adapters'
      const { importedFiles } = ts.preProcessFile(readFileSync(path, 'utf8'))

      for (const { fileName: source } of importedFiles) {
        const message = `${path} importa ${source}`

        if (source.startsWith('.')) {
          // Importações relativas ficam dentro da própria feature ou workflow.
          const target = resolve(dirname(path), source)
          assert.notEqual(relative(scope, target).split(sep)[0], '..', message)

          if (domain) {
            assert.equal(relative(scope, target).split(sep)[0], 'domain', message)
          }
        } else {
          assert.doesNotMatch(source, transport, message)

          assert.doesNotMatch(source, /^@starter\/(api|workers|web)(\/|$)/, message)
          assert.doesNotMatch(source, /^@starter\/features\/[^/]+\//, message)

          if (domain) {
            assert.doesNotMatch(source, persistence, message)
          } else if (!adapter) {
            // Serviços e workflows podem usar Connection. SQL e schema ficam nos adaptadores.
            assert.doesNotMatch(source, /^(?:drizzle-orm|pg(?:\/|$)|@starter\/database\/)/, message)
          }

          if (layer === 'features') {
            assert.doesNotMatch(source, /^@starter\/workflows(\/|$)/, message)
          }
        }
      }
    }
  })
}
