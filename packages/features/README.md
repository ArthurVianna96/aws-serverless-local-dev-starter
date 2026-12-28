# Funcionalidades

Cada pasta em [src](src) contém as regras e os casos de uso de uma funcionalidade.

## Por que as regras ficam fora da API?

Uma tarefa pode chegar pelo Fastify ou por uma mensagem enquanto a API está desligada. Se a regra de reenvio existisse apenas na rota, o consumidor teria de chamar a API ou repetir a implementação. Aqui cada processo importa o serviço da funcionalidade e o executa com a própria conexão ao banco.

Por exemplo, o mesmo ID com outro título gera `TaskConflict` no serviço. A [API](../../apps/api/README.md) traduz o conflito para HTTP 409. O [consumidor](../../apps/workers/README.md) informa qual item do lote falhou. A decisão é a mesma, e os transportes comunicam o resultado de formas diferentes.

## Organização por funcionalidade

| Camada    | Projetos                                                          | Tarefas                                                               |
| --------- | ----------------------------------------------------------------- | --------------------------------------------------------------------- |
| Domínio   | [Identidade e nome](src/projects/domain/project.ts)               | [Identidade, título e projeto opcional](src/tasks/domain/task.ts)     |
| Aplicação | [Criar, listar e consultar](src/projects/application/projects.ts) | [Criar, listar, consultar e concluir](src/tasks/application/tasks.ts) |
| Saída     | [PostgreSQL](src/projects/adapters/postgres/index.ts)             | [PostgreSQL](src/tasks/adapters/postgres/index.ts)                    |

Cada serviço declara a porta que usa no próprio arquivo. [tasks.ts](src/tasks/application/tasks.ts) define `TaskRepository` e [projects.ts](src/projects/application/projects.ts) define `ProjectRepository`. Os adaptadores PostgreSQL usam `import type` para implementar essas interfaces.

A [API](../../apps/api/src/app.ts) e o [worker](../../apps/workers/src/tasks/worker.ts) criam o serviço com `scope.create(createTaskService)`. A [rota HTTP](../../apps/api/src/http/routes/tasks.ts) e o [consumidor SQS](../../apps/workers/src/tasks/consumer.ts) recebem esse serviço e chamam `tasks.create`.

O [workflow de criação de projeto](../workflows/README.md) passa o mesmo `tx` aos dois serviços. As tabelas e migrações ficam em [database](../database/README.md).

Com o PostgreSQL ativo, rode `yarn test packages/features` na raiz para testar as regras e os repositórios.
