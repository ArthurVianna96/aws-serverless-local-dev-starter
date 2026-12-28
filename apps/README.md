# Aplicações

Cada pasta em `apps/` contém um programa que pode rodar separadamente. Para decidir quais entradas manter no seu projeto, veja a [visão geral do boilerplate](../README.md#o-que-manter-no-seu-projeto).

## Pontos de entrada

| Aplicação                    | Execução local                                        | Publicação no exemplo                                        | Código compartilhado                                   |
| ---------------------------- | ----------------------------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------ |
| [api](api/README.md)         | [Servidor HTTP](api/src/entrypoints/server.ts)        | [Lambda HTTP](api/src/entrypoints/lambda.ts) com API Gateway | [Fastify e plugins de rotas](api/src/app.ts)           |
| [workers](workers/README.md) | [Processo que lê a fila](workers/src/tasks/worker.ts) | [Lambda SQS](workers/src/tasks/lambda.ts)                    | [Consumidor de tarefas](workers/src/tasks/consumer.ts) |
| [web](web/README.md)         | [React com Vite](web/src/main.tsx)                    | Build estático, fora do template SAM                         | [Cliente HTTP](web/src/task-client.ts)                 |

## Preciso criar um endpoint para cada Lambda?

Escolha os pontos de entrada a partir das operações que a aplicação precisa oferecer. Neste projeto há uma rota para criar tarefas porque a Web precisa de uma resposta imediata. Há também um consumidor para pedidos que chegam pela fila. As duas entradas usam [o mesmo serviço](../packages/features/src/tasks/application/tasks.ts). O worker pode processar pedidos mesmo com o Fastify desligado.

Imagine agora três Lambdas em sequência para receber um pedido, processá-lo e enviar uma notificação. Para testar a segunda etapa isoladamente, reproduza o evento que ela recebe. Para testar a experiência completa, dispare a primeira ação e observe o efeito da última. Se as etapas se conectam por filas, cada etapa precisa de um consumidor ativo e das regras de entrega correspondentes. Três requisições manuais no Postman pulariam justamente essas conexões.

O exemplo implementa uma etapa assíncrona, a criação da tarefa. Para ampliá-lo, veja [como adicionar outro consumidor](workers/README.md#adicionar-outra-lambda). Se a operação inteira cabe numa transação do banco, veja [quando usar um workflow](../packages/workflows/README.md).

## Rodar localmente

Com o [PostgreSQL preparado](../infra/local/README.md#postgresql-com-a-api-no-host), rode os comandos na raiz.

| Objetivo                                                                                       | Comando                                                                                                               |
| ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Iniciar a API e a Web                                                                          | `yarn dev`                                                                                                            |
| Iniciar só a API ou só a Web                                                                   | `yarn dev:api` ou `yarn dev:web`                                                                                      |
| Entregar um [lote de exemplo](../infra/aws/events/sqs.json) ao consumidor sem iniciar uma fila | `yarn event:local`                                                                                                    |
| Iniciar banco, API, emulador e worker no Docker                                                | Pare a API do host e rode `yarn aws-local:up`. Siga o [guia do emulador](../docs/aws-local.md) para publicar eventos. |
| Testar o roteamento pelo EventBridge, a reentrega e a fila de mensagens mortas                 | `yarn smoke:aws-local` usa um ambiente Docker isolado.                                                                |
| Testar os dois handlers Lambda compilados                                                      | `yarn build:lambdas && yarn smoke:lambda`                                                                             |

## Conferir a criação por HTTP e SQS

A rota HTTP grava a tarefa pelo serviço, sem publicar uma mensagem. Para ver como as duas entradas tratam o mesmo pedido, use o mesmo banco nos dois terminais.

1. Inicie a API com `yarn dev:api`. No [Swagger UI](http://127.0.0.1:3000/docs/) ou nos [exemplos HTTP](api/examples/tasks.http), envie `POST /tasks` com um ID novo. A primeira chamada retorna `201`. Repita o pedido para obter `200` ou troque apenas o título para obter `409`.
2. Em outro terminal, rode `yarn event:local`. Abra o [evento de exemplo](../infra/aws/events/sqs.json). Dentro de `Records[0].body`, copie o valor de `data.id` e consulte `GET /tasks/:id` na API.
3. Envie apenas o objeto `data` como corpo de `POST /tasks`. A resposta `200` confirma que a API encontrou a tarefa criada pelo consumidor.

## Publicar só o worker

O [template SAM](../infra/aws/template.yaml) inclui as entradas HTTP e SQS. Para implantar apenas a parte de eventos, retire os recursos `TasksHttpApi`, `ApiFunction` e `ApiLogs` e a saída `ApiUrl`. Você pode continuar usando `yarn dev:api` localmente. O [guia da AWS](../docs/aws.md) detalha a configuração do banco e da fila.
