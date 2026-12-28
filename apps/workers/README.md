# Consumidores de eventos

Cada pasta em [src](src) agrupa as entradas de uma funcionalidade. Em [tasks](src/tasks), o [worker local](src/tasks/worker.ts) consulta a fila do emulador e [confirma os sucessos](src/batch.ts) com o recibo de cada entrega. A [Lambda SQS](src/tasks/lambda.ts) devolve `batchItemFailures` à AWS.

O [consumidor](src/tasks/consumer.ts) aceita `TaskRequested.v1` direto ou dentro do [envelope do EventBridge](src/tasks/eventbridge.ts) e chama `tasks.create`. O [processamento do lote](src/batch.ts) identifica as mensagens que falharam. Outros consumidores SQS podem reutilizá-lo. O serviço `worker` do Compose executa apenas o consumidor de tarefas.

O worker e a Lambda montam o serviço com `scope.create(createTaskService)` e o entregam a `taskConsumer`. O consumidor precisa apenas de `tasks.create`. [createTaskService](../../packages/features/src/tasks/application/tasks.ts) conecta o serviço ao repositório.

## Como testar uma etapa sem publicar uma Lambda

| Entrada                                   | O que acontece                                                                                                                      | O que você consegue verificar                                                |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `yarn event:local`                        | O [script](scripts/invoke.ts) lê um JSON, chama o consumidor uma vez e encerra.                                                     | Validação, falhas por registro e efeito no banco. Não há fila nesse caminho. |
| `yarn event:publish`                      | No perfil `aws`, o [publicador](scripts/publish.ts) chama `PutEvents`. A regra encaminha o evento à SQS e o worker consulta a fila. | Filtragem, entrega, confirmação, reentrega e persistência.                   |
| `yarn build:lambdas && yarn smoke:lambda` | O teste chama os handlers compilados com eventos salvos.                                                                            | Empacotamento e comportamento dos handlers, sem invocação gerenciada.        |

Compare o [lote direto](../../infra/aws/events/sqs.json) e o [lote com envelope](../../infra/aws/events/sqs-eventbridge.json). No primeiro, `record.body` contém o JSON de `TaskRequested.v1`. No segundo, o consumidor valida `source=starter.tasks` e `detail-type=TaskRequested.v1` e lê o pedido em `detail`. Para testar esse segundo formato sem o emulador, rode `yarn event:local infra/aws/events/sqs-eventbridge.json` com o banco local migrado.

### O que acontece se o worker cair?

O banco pode confirmar a gravação antes de o worker apagar a mensagem. Se ela voltar à fila, o [serviço](../../packages/features/src/tasks/application/tasks.ts) reconhece o mesmo `data.id`, título e projeto. Ele preserva a tarefa existente. Reutilizar o ID com outro título ou projeto gera conflito e o registro fica pendente para nova tentativa.

O `messageId` identifica um item que falhou no lote. O `ReceiptHandle` permite ao worker local apagar uma entrega bem-sucedida. Na AWS, o mapeamento SQS da Lambda interpreta `batchItemFailures` e cuida da confirmação. O [teste integrado](../../scripts/smoke-aws.mjs) provoca uma falha transitória no banco e verifica também a chegada de um conflito à DLQ.

## Rodar na raiz

Antes de usar `yarn event:local`, confira se `DATABASE_URL` aponta para o [banco local](../../infra/local/README.md). O script persiste as tarefas no destino configurado. Para publicar pelo EventBridge emulado, libere a porta 3000 e rode os comandos abaixo.

```sh
yarn aws-local:up
ID=$(node -p 'crypto.randomUUID()')
yarn event:publish "Revisar proposta" "$ID"
yarn compose --profile aws logs --tail=30 worker
curl -i "http://127.0.0.1:3000/tasks/$ID"
```

Se o GET retornar `404` imediatamente, aguarde o consumo e repita a consulta pelo ID da tarefa. O `eventId` identifica a publicação no barramento.

Para vincular a tarefa a um projeto existente, use `yarn event:publish "Revisar proposta" "$TASK_ID" "$PROJECT_ID"` com os dois UUIDs definidos. Ao terminar, rode `yarn aws-local:down`. Veja o [guia do emulador](../../docs/aws-local.md).

`yarn test apps/workers` verifica confirmações, reentregas e publicação. `yarn build:workers` gera `apps/workers/dist/worker.mjs`. O Compose executa o TypeScript diretamente.

## Adicionar outra Lambda

Crie `src/<funcionalidade>/lambda.ts` e conecte o evento ao caso de uso em `consumer.ts` na mesma pasta. Registre o handler em [build-lambdas.mjs](../../scripts/build-lambdas.mjs) e configure a origem dos eventos e as permissões no [SAM](../../infra/aws/template.yaml). Inclua um evento de exemplo e exercite o bundle em [smoke-lambda.mjs](../../scripts/smoke-lambda.mjs).

Para reproduzir a nova etapa localmente, configure a fila, o filtro e o destino em [provision.ts](scripts/provision.ts). Adicione o processo consumidor ao [Compose](../../infra/local/compose.yaml) e cubra a entrega com um teste que publique na origem e verifique o resultado final. Um handler novo, por si só, não recebe mensagens no ambiente local.
