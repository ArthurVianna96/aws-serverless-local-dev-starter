# API HTTP

O [servidor](src/entrypoints/server.ts) e a [Lambda HTTP](src/entrypoints/lambda.ts) leem a [configuração](src/config/env.ts) e chamam `buildApp` em [app.ts](src/app.ts). A função cria o Fastify, configura a validação e registra os plugins HTTP.

Ambos usam [openServices](../../packages/features/src/index.ts) para abrir o escopo dos serviços. O servidor abre a porta HTTP e chama `scope.close` ao encerrar. A Lambda adapta eventos do API Gateway ao Fastify e reutiliza a instância entre chamadas.

Cada arquivo em [http/routes](src/http/routes) exporta um plugin do Fastify. [app.ts](src/app.ts) passa os serviços pelas opções de `app.register`. Os [apresentadores](src/http/presenters.ts) convertem as datas para ISO 8601.

- [taskRoutes](src/http/routes/tasks.ts) recebe o serviço de tarefas. `GET /tasks?projectId=...` filtra pelo projeto.
- [projectRoutes](src/http/routes/projects.ts) recebe as consultas de projetos e a função `createProject`. `POST /projects` chama o [workflow](../../packages/workflows/README.md) que grava o projeto e as tarefas na mesma transação.
- [healthRoutes](src/http/routes/health.ts) recebe `checkReady` para `/health/ready`. A rota `/health/live` verifica apenas se a API responde.

## Quando depurar por HTTP

Para investigar por que uma tarefa repetida resulta em `200` ou `409`, rode `yarn dev:api` com o banco migrado e coloque um breakpoint em [`tasks.create`](../../packages/features/src/tasks/application/tasks.ts). Envie `POST /tasks` pelo Postman ou Swagger. O Nodemon reinicia o servidor ao alterar o código do backend. A Lambda HTTP e o servidor local registram as mesmas rotas.

Esse caminho grava no PostgreSQL durante a requisição. Se a dúvida for por que uma mensagem não chegou, [publique pelo EventBridge](../workers/README.md#rodar-na-raiz) e use `GET /tasks/:id` para observar o resultado. Criar a mesma tarefa por HTTP antes da consulta pode esconder uma falha na fila.

## Adicionar rotas

Exporte um `FastifyPluginAsyncZod` com as opções que o plugin precisa. Em `app.ts`, passe [createTaskService](../../packages/features/src/tasks/application/tasks.ts) para `scope.create`.

```ts
app.register(taskRoutes, { tasks: scope.create(createTaskService) })
```

Os plugins de rotas têm escopos próprios. [Erros](src/http/errors.ts) e [OpenAPI](src/http/openapi.ts) usam `fastify-plugin` para compartilhar o escopo da API. Em desenvolvimento, o servidor passa o plugin do OpenAPI para `buildApp`, que o registra antes das rotas para que o Swagger inclua todos os endpoints.

## Rodar na raiz

Prepare o [PostgreSQL local](../../infra/local/README.md) e rode `yarn dev:api`. Em desenvolvimento, [openapi.ts](src/http/openapi.ts) disponibiliza o [Swagger UI](http://127.0.0.1:3000/docs/). Veja os [exemplos HTTP](../../examples/tasks.http) e os [status esperados](../../docs/testes.md).

- `yarn test apps/api` usa `app.inject()` com PostgreSQL isolado.
- `yarn build:api` gera `apps/api/dist/server.mjs`. Inicie com `yarn workspace @starter/api start`.
- `yarn build:lambdas` gera `dist/api.cjs` e o handler SQS. [Como testar](../../infra/aws/README.md).
