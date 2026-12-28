# API, testes e diagnóstico

## Exercício com curl

Com `yarn dev:api` ou `yarn dev` ativo, use outro terminal. Os mesmos exemplos estão em [tasks.http](../apps/api/examples/tasks.http).

```sh
API=http://127.0.0.1:3000
ID=98eca152-1906-49be-81c0-8cf57bbc41d0

curl -i "$API/tasks" -H 'Content-Type: application/json' \
  -d '{"id":"98eca152-1906-49be-81c0-8cf57bbc41d0","title":"Revisar proposta"}'
curl -i "$API/tasks/$ID"
curl -i -X POST "$API/tasks/$ID/complete"
curl -i "$API/tasks"
```

| Operação                                                     | Resultado esperado                                                     |
| ------------------------------------------------------------ | ---------------------------------------------------------------------- |
| Criar com UUID novo e título de 1 a 160 caracteres após trim | 201, cabeçalho Location e tarefa com `completedAt: null`               |
| Repetir os mesmos dados                                      | 200 e mesmo registro                                                   |
| Usar o mesmo ID para outro título ou projeto                 | 409 e código `ID_CONFLICT`                                             |
| Enviar UUID inválido, campo extra na criação ou título vazio | 400                                                                    |
| Concluir novamente                                           | 200 e horário original                                                 |
| Consultar ou concluir UUID válido inexistente                | 404                                                                    |
| Listar                                                       | 200 com `items`, até 100 tarefas por data de criação e ID decrescentes |

Para testar projetos, use o [segundo bloco de exemplos](../apps/api/examples/tasks.http). `POST /projects` aceita nome de até 100 caracteres e 1 a 20 tarefas com IDs distintos. A criação retorna 201. O mesmo pedido retorna 200. Alterar o nome ou a sequência inicial com o mesmo ID retorna 409. Uma tarefa inválida impede a criação do projeto inteiro.

`GET /projects` lista os 100 projetos mais recentes. `GET /projects/:id` retorna os dados do projeto. `GET /tasks?projectId=...` inclui também as tarefas adicionadas depois. Um `POST /tasks` com projeto inexistente retorna 404.

A API gera `x-request-id`. Erros têm `code`, `message` e `requestId`. Em desenvolvimento, confira a especificação em [OpenAPI JSON](http://127.0.0.1:3000/docs/json). Em `/health/live` a resposta indica que o processo responde. `/health/ready` verifica as tabelas de projetos e tarefas e responde 503 se estiver indisponível.

## Escolha o teste mais curto que responda à dúvida

| Comando na raiz                           | Cobertura                                                                                                                |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `yarn test:watch`                         | Reexecução dos testes Vitest ao editar código                                                                            |
| `yarn test`                               | Features, workflows, Fastify, SQS, integração entre entradas e repositórios PostgreSQL                                   |
| `yarn event:local`                        | Lê [sqs.json](../infra/aws/events/sqs.json) e invoca o consumidor uma vez                                                |
| `yarn event:local caminho/lote.json`      | Mesmo teste com envelope local relativo à raiz. Retorna código diferente de zero se houver falha de um item              |
| `yarn build:lambdas && yarn smoke:lambda` | Executa os bundles de HTTP v2 e SQS no mesmo schema isolado do PostgreSQL                                                |
| `yarn smoke:http`                         | Com Web e API ativas, percorre o proxy do Vite, cria, reenvia, provoca conflito, conclui uma tarefa e filtra por projeto |
| `yarn smoke:aws-local`                    | [Projeto Docker descartável](aws-local.md) com EventBridge, SQS, PostgreSQL, leitura por HTTP, reentrega e DLQ           |
| `yarn storybook:test`                     | [Componentes e telas](storybook.md#testar-o-catálogo) em Chromium com interações e acessibilidade nos três temas         |

Para isolar uma suíte, rode `yarn test packages/database`, `yarn test packages/features`, `yarn test packages/workflows`, `yarn test apps/api` ou `yarn test apps/workers`. Para testar a [integração entre SQS e HTTP](../tests/tasks.integration.test.ts), rode `yarn test tests/tasks.integration.test.ts`. O comando `yarn check` também executa os [testes de arquitetura](../scripts/architecture.test.mjs).

Os testes de banco precisam de PostgreSQL. Na raiz, rode `yarn compose up -d --wait` e `yarn test`. [testDatabase](../packages/database/src/testing.ts) cria um schema aleatório, confere o isolamento, aplica as migrações e remove esse schema ao terminar. Para usar outro banco, defina `TEST_DATABASE_URL` no shell. A suíte ignora `DATABASE_URL`.

O CI fornece PostgreSQL descartável. `yarn check` inclui o teste das Lambdas compiladas e dispensa conta AWS e emulador.

## Recuperação de falhas

| Sintoma                                         | O que conferir                                                                                                                                                  |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Yarn 1 ou erro com `workspace:*`                | Rode `corepack yarn --version` na raiz. A versão deve coincidir com `packageManager`                                                                            |
| Porta ocupada                                   | Pare o processo anterior. `dev:prototype` e `dev:web` usam 5180. Para mudar o backend use `PORT=3100 API_ORIGIN=http://127.0.0.1:3100 yarn dev`                 |
| A tarefa criada pelo evento não aparece na tela | Confira o destino de `DATABASE_URL`, selecione **Todos os projetos** e atualize a lista                                                                         |
| A tabela não existe                             | Confirme o destino em `apps/api/.env`, aguarde o banco e aplique `yarn db:migrate`                                                                              |
| Erro de contrato                                | O campo `body` contém uma string JSON com [o evento direto](../infra/aws/events/sqs.json) ou [o envelope EventBridge](../infra/aws/events/sqs-eventbridge.json) |
| Falta Chromium                                  | Rode `yarn browser:install`, inclusive após atualizar o Playwright. Em Linux, use `yarn browser:install --with-deps`                                            |
| `listen EPERM` nos testes do Storybook          | O ambiente bloqueia portas locais. Execute os testes em um ambiente que permita servidores em `127.0.0.1`                                                       |
| Acessibilidade falha em um tema                 | Abra a story no tema indicado e inspecione o painel de acessibilidade. Confira nome, foco, contraste e estado ocupado                                           |

## Limites

A UI não autentica usuários. A lista tem limite fixo. O protótipo restaura os dados de exemplo ao recarregar. O teste da Lambda usa envelopes gravados. Use o [emulador](aws-local.md) para investigar o roteamento e a reentrega. Para validar permissões e o mapeamento da Lambda, siga o [guia de integração AWS](aws.md).
