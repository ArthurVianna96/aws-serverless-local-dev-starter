# Testar EventBridge e SQS no Compose

O publicador envia `TaskRequested.v1` ao barramento `starter`. A regra `task-requested` entrega o evento à fila `tasks`. O worker lê a mensagem, cria a tarefa no PostgreSQL e a API responde a `GET /tasks/:id`. Esse caminho funciona sem conta AWS. O `POST /tasks` continua síncrono.

## Verificar o fluxo em um projeto descartável

Com Docker ativo, execute o teste na raiz do projeto.

```sh
yarn smoke:aws-local
```

O [teste](../scripts/smoke-aws.mjs) cria um projeto Compose com nome aleatório e portas livres. Ele remove os containers, as imagens locais e os volumes desse projeto ao terminar. A primeira execução baixa imagens, dependências e o RPM do emulador.

1. O [probe](../apps/workers/scripts/probe.ts) publica três eventos com o mesmo ID de tarefa. Um tem origem incorreta e outro tem tipo incorreto. Ele aguarda até 20 segundos pela entrega correta, observa a fila por pelo menos 4 segundos e compara o ID do evento e os dados recebidos. Só então o worker inicia.
2. Com o worker parado, o teste publica duas vezes a mesma tarefa e confirma duas mensagens pendentes e HTTP 404. Ao reiniciar o worker, espera a fila esvaziar e confere o ID, o título e uma única tarefa na lista.
3. O teste cria um projeto por HTTP e envia outra tarefa pelo EventBridge com o mesmo `projectId`. O filtro `GET /tasks?projectId=...` deve retornar somente as duas tarefas desse projeto.
4. O teste para o PostgreSQL, publica outra tarefa, aguarda a falha de consumo e religa o banco. O mesmo ID deve aparecer no GET após a reentrega.
5. Um novo título para o primeiro ID causa conflito. O teste localiza o ID desse evento na fila `tasks-dlq` e confere que a tarefa original continua intacta.

O teste só publica via `PutEvents`. Para testar um lote parcialmente inválido sem depender de como a fila agrupa as entregas, rode `yarn test` e veja [worker.test.ts](../apps/workers/tests/worker.test.ts).

## Manter o ambiente ativo

Pare a API do host para liberar a porta 3000. O perfil `aws` usa o PostgreSQL do mesmo projeto Compose e aplica as migrações no serviço `migrate`. Os containers usam `postgres:5432`. A configuração do host em `apps/api/.env` fica fora das imagens.

```sh
yarn aws-local:up
yarn compose --profile aws logs emulator init probe worker
ID=$(node -p 'crypto.randomUUID()')
yarn event:publish "Revisar proposta" "$ID"
curl -i "http://127.0.0.1:${API_PORT:-3000}/tasks/$ID"
```

O publicador imprime `id`, `title` e `eventId`. Sem argumentos, gera um UUID e usa o título do exemplo. Se o GET responder 404 logo após a publicação, repita a consulta. O ID retornado por `PutEvents` comprova a aceitação pelo barramento. A leitura HTTP confirma a persistência.

Para anexar uma tarefa, consulte `GET /projects` e copie o UUID do projeto para `PROJECT_ID`. Rode `yarn event:publish "Conferir entrega" "$(node -p 'crypto.randomUUID()')" "$PROJECT_ID"`.

Use `yarn dev:web` para abrir a tela em [127.0.0.1:5180](http://127.0.0.1:5180). Atualize a lista após o consumo. Para depurar a API com recarga automática, pare apenas o serviço `api` e rode `yarn dev:api` no host com `DATABASE_URL` apontando para o mesmo banco em `127.0.0.1:5439`.

```sh
yarn compose --profile aws stop worker
yarn event:publish "Aguardar o worker"
yarn compose --profile aws restart --no-deps worker
yarn compose --profile aws logs --tail=30 worker
yarn aws-local:down
```

`yarn aws-local:up` para o worker antes de repetir a verificação da fila. `yarn aws-local:down` encerra também o banco e preserva seu volume. O emulador guarda filas e regras em memória. Ao encerrar o emulador, as mensagens pendentes se perdem.

Para outra cópia em paralelo, defina estas variáveis em outro terminal antes de iniciar os serviços. Mantenha o mesmo nome de projeto até encerrar a cópia.

```sh
export COMPOSE_PROJECT_NAME=tasks-b
export POSTGRES_PORT=5440
export API_PORT=3100
export API_ORIGIN=http://127.0.0.1:3100
yarn aws-local:up
```

## Contrato e confirmação

O [provisionamento](../apps/workers/scripts/provision.ts) restringe a regra a `source=starter.tasks` e `detail-type=TaskRequested.v1`. A política da fila permite envio pelo ARN da regra. O [consumidor](../apps/workers/src/tasks/consumer.ts) valida os mesmos campos no [envelope](../apps/workers/src/tasks/eventbridge.ts) e lê a tarefa em `detail.data`. Para testar os dois formatos sem emulador, use o [PostgreSQL local migrado](../infra/local/README.md) e os arquivos de exemplo.

```sh
yarn event:local
yarn event:local infra/aws/events/sqs-eventbridge.json
```

O worker recebe até cinco mensagens por vez. Ele apaga cada sucesso com o `ReceiptHandle` da entrega atual. Uma falha de lote impede todas as confirmações. A fila mantém as mensagens invisíveis por 8 segundos e permite três recebimentos antes da DLQ. Ao receber SIGTERM, o worker interrompe a espera por novas mensagens, termina o lote atual e fecha o pool.

## Isolamento e versão

O [Compose](../infra/local/compose.yaml) publica apenas as portas locais da API e do banco. Os clientes compartilham a rede do emulador e usam `https://127.0.0.1:9297` em `us-west-2`. A CA e as credenciais vêm de um volume montado para leitura. O [SDK](../apps/workers/src/clients.ts) ignora o host da URL de fila e recusa o modo de produção. O [SAM](aws.md) continua independente do emulador.

O [Dockerfile](../infra/local/Dockerfile.emulator) fixa [AWS Emulator 1.0.1371](https://github.com/aws/aws-emulator/releases/tag/v1.0.1371) pelo [nome do RPM](https://docs.aws.amazon.com/emulator/latest/userguide/versioning.html). O container imprime a versão no início do log.
