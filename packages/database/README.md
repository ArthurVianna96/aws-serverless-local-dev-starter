# Banco de dados

`@starter/database` centraliza a conexão com o PostgreSQL, o schema do Drizzle e as migrações. A API e os workers usam a mesma estrutura de dados. Os testes conseguem reproduzi-la em um schema isolado.

## Por que o mesmo banco nos dois caminhos?

No [perfil com AWS Emulator](../../infra/local/README.md), o worker e a API são processos distintos. O worker grava a tarefa recebida da fila. A API consulta essa gravação quando a Web pede a lista. Um repositório em memória por processo esconderia esse efeito do outro processo.

Se o worker indicar sucesso e o GET continuar retornando `404` para o ID da tarefa, confira o destino das conexões. Os containers usam `postgres:5432`. No host, a porta padrão é `127.0.0.1:5439`. O comando `yarn event:local` segue a `DATABASE_URL` do host. Confira o destino antes de processar o arquivo de exemplo.

## Onde fazer cada mudança

| Mudança                         | Onde implementar                                                                                                                      |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Conexão ou tamanho do pool      | Na [configuração](src/env.ts) e no [pool](src/pool.ts) deste pacote.                                                                  |
| Tabela, coluna, chave ou índice | No [schema compartilhado](src/schema/index.ts).                                                                                       |
| Consulta ou gravação            | No [adaptador da funcionalidade](../features/src/tasks/adapters/postgres/index.ts). Importe as tabelas de `@starter/database/schema`. |
| Transação entre funcionalidades | No [workflow](../workflows/README.md). O tipo [Connection](src/index.ts) permite passar a mesma transação aos serviços.               |

## Usar o banco em uma aplicação

Prepare o [PostgreSQL local](../../infra/local/README.md#postgresql-com-a-api-no-host). Use `DATABASE_URL` no desenvolvimento ou `DATABASE_SECRET_ARN` para ler um segredo JSON com o campo `url`. Defina apenas uma das duas variáveis. O worker local e `yarn event:local` exigem `DATABASE_URL` fora de produção.

Na inicialização do backend, chame [openServices](../features/src/index.ts) uma vez. Os serviços e workflows criados com `scope.create` compartilham um pool. `PG_POOL_MAX` limita as conexões por processo ou instância de Lambda. O padrão é 5.

Em um script, use `finally` para fechar o pool ao terminar.

```ts
import { openServices } from '@starter/features'
import { createTaskService } from '@starter/features/tasks'

const scope = await openServices()

try {
  const tasks = scope.create(createTaskService)
  console.log(await tasks.list())
} finally {
  await scope.close()
}
```

O [servidor HTTP](../../apps/api/src/entrypoints/server.ts) fecha o escopo ao encerrar. A [Lambda](../../apps/api/src/entrypoints/lambda.ts) reutiliza o escopo entre invocações da mesma instância. O [worker local](../../apps/workers/src/tasks/worker.ts) usa `scope.checkReady()` para verificar o schema antes de consumir a fila.

## Alterar a estrutura do banco

1. Edite [src/schema/index.ts](src/schema/index.ts) e rode `yarn db:generate --name=nome_da_mudanca` na raiz.
2. Revise o SQL em [drizzle](drizzle). Confira como a migração trata os dados existentes. Para corrigir uma migração já aplicada, gere outra.
3. Confira o banco de destino e rode `yarn db:migrate` antes de iniciar os apps. O comando lê `apps/api/.env` quando o arquivo existe.
4. Atualize o adaptador e os testes da funcionalidade. Versione o schema, o SQL e os metadados gerados juntos.

## Testes

Use [testDatabase()](src/testing.ts) de `@starter/database/testing` para criar um schema isolado com as migrações aplicadas. No Vitest, registre `onTestFinished(close)` com a função `close` devolvida por `testDatabase()`. Ela fecha o pool e remove o schema. Veja o [exemplo de uso](../workflows/tests/create-project-with-tasks.test.ts).

Rode `yarn test packages/database` com o PostgreSQL ativo. Os testes usam o banco do Compose em `127.0.0.1:5439/tasks` e ignoram a `DATABASE_URL` da aplicação. Para outro banco de testes, defina `TEST_DATABASE_URL` no shell com um usuário que possa criar schemas.
