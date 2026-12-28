# Infraestrutura local

Com o Docker ativo, rode os comandos na raiz do projeto. `yarn compose` repassa os argumentos para `docker compose -f infra/local/compose.yaml`. O [Compose](compose.yaml) sobe só o PostgreSQL por padrão.

## Quem executa cada parte?

O Docker Compose coordena os processos locais. O AWS Emulator atende chamadas aos serviços de mensageria em um único container. O código da aplicação roda em Node.js. O Compose é o único orquestrador necessário. O perfil funciona sem conta AWS e sem um container para cada Lambda.

| Serviço do perfil `aws` | Responsabilidade                                                                                                 | Duração      |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------- | ------------ |
| `postgres`              | Compartilha os dados entre API e worker.                                                                         | Contínua     |
| `migrate`               | Aplica as migrações após o banco ficar disponível.                                                               | Uma execução |
| `api`                   | Inicia o Fastify depois de `migrate`.                                                                            | Contínua     |
| `emulator`              | Disponibiliza as APIs locais de EventBridge e SQS.                                                               | Contínua     |
| `init`                  | [Cria os recursos](../../apps/workers/scripts/provision.ts), incluindo regra, política da fila e DLQ.            | Uma execução |
| `probe`                 | [Publica eventos de controle](../../apps/workers/scripts/probe.ts) e confere a chegada do evento esperado à SQS. | Uma execução |
| `worker`                | Espera `migrate` e `probe`, lê a fila e grava no PostgreSQL.                                                     | Contínua     |

O banco e o emulador podem iniciar em paralelo. A API pode estar pronta enquanto o teste de roteamento ainda está em andamento. Ver `migrate`, `init` e `probe` encerrados com código zero em `yarn compose --profile aws ps -a` é esperado. A Web roda à parte, com `yarn dev:web` no host.

Os [clientes locais](../../apps/workers/src/clients.ts) usam o certificado e as credenciais gerados pelo emulador. `init`, `probe` e `worker` compartilham a rede dele, por isso conseguem chegar a `https://127.0.0.1:9297`. Essa porta não é publicada no host. Use `yarn event:publish` para executar o publicador nessa mesma rede.

## PostgreSQL com a API no host

O [exemplo](../../apps/api/.env.example) usa `127.0.0.1:5439`. Se `apps/api/.env` já existir, confira o destino de `DATABASE_URL` antes de aplicar as migrações. O comando `cp -n` preserva o arquivo existente.

```sh
yarn compose up -d --wait
cp -n apps/api/.env.example apps/api/.env
yarn db:migrate
yarn dev
```

Use `yarn compose ps` para conferir o estado e `yarn compose logs postgres` para investigar falhas. Depois de parar a [API e a Web](../../apps/README.md), rode `yarn compose down`. O volume `pgdata` mantém os dados. A opção `--volumes` apaga o volume.

## API e worker no Docker

O perfil `aws` usa o mesmo banco, aplica as migrações e testa a entrega do EventBridge à SQS antes de iniciar o worker. Libere a porta 3000 da API no host.

```sh
yarn aws-local:up
yarn event:publish "Revisar proposta"
yarn compose --profile aws logs probe worker
curl http://127.0.0.1:3000/tasks
```

O consumo é assíncrono. Se a tarefa ainda não apareceu, repita a consulta. Ao terminar, rode `yarn aws-local:down` para encerrar os serviços, inclusive o banco. Os projetos e tarefas persistem, mas o emulador perde as mensagens pendentes.

O [Dockerfile](Dockerfile) usa a raiz do repositório para montar a imagem da [API](../../apps/api/README.md), do [worker](../../apps/workers/README.md) e dos scripts locais. O [Dockerfile do emulador](Dockerfile.emulator) usa esta pasta. Para testar o fluxo completo em um projeto descartável, rode `yarn smoke:aws-local`.

## Publiquei a tarefa e ela não apareceu

Use um UUID novo e confira os três sinais abaixo. O [roteiro completo](../../docs/aws-local.md#manter-o-ambiente-ativo) mostra como publicar e consultar pelo mesmo ID.

| Evidência                                                            | O que ela confirma                                                                    | Se faltar                                                                                                                                                   |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `eventId` no retorno de `yarn event:publish`                         | O EventBridge aceitou a publicação.                                                   | Confira `yarn compose --profile aws logs emulator init`.                                                                                                    |
| `PASS EventBridge -> SQS` em `yarn compose --profile aws logs probe` | A regra entregou o evento de controle correto durante a verificação de inicialização. | Confira a origem, o tipo, o destino e a política da fila em [provision.ts](../../apps/workers/scripts/provision.ts).                                        |
| `GET /tasks/:id` retorna `200` com o título esperado                 | A API consegue ler a tarefa persistida.                                               | Se o `404` persistir, confira `yarn compose --profile aws logs --tail=30 worker` e se API e worker usam o [mesmo banco](../../packages/database/README.md). |

O probe publica mensagens próprias. Para observar o efeito do consumo, [pause o worker e publique outra tarefa](../../docs/aws-local.md#manter-o-ambiente-ativo). A API ainda responde, mas a nova tarefa só aparece após a retomada do worker.

## Depurar sem reconstruir tudo

Se estiver mexendo nas rotas, mantenha o emulador, o banco e o worker ativos. Pare somente a API do Docker e inicie a API local com recarga automática. Antes, confira se `apps/api/.env` aponta para o mesmo banco, por padrão em `127.0.0.1:5439`.

```sh
yarn compose --profile aws stop api
yarn dev:api
```

O [Dockerfile](Dockerfile) copia os fontes durante o build. Uma mudança feita no host não atualiza o worker em execução. Para testar código novo nos containers, pare a API do host e rode `yarn aws-local:up` novamente. O script também interrompe o worker antes de executar o probe, evitando que os dois disputem a mensagem de controle.

## Outra cópia do projeto

Se duas pessoas estiverem alterando o mesmo consumidor, cada uma pode usar sua branch e a fila da própria máquina. Isso evita que uma versão consuma os eventos da outra. As mudanças no código continuam sendo conciliadas no Git e verificadas no CI.

Na mesma máquina, duas pastas podem compartilhar recursos sem querer. Por padrão, o Compose usa o projeto `fastify-hexagonal-starter` e o volume `fastify-hexagonal-starter_pgdata`. Para isolar outra cópia, defina `COMPOSE_PROJECT_NAME` e portas livres em `POSTGRES_PORT` e `API_PORT`. Ajuste `DATABASE_URL` e `API_ORIGIN` no host se mudar as portas. A Web usa a porta fixa 5180 por padrão. Para uma segunda instância, escolha outra porta livre com `yarn workspace @starter/web dev --port 5181`.

Veja o [exemplo com outras portas](../../docs/aws-local.md#manter-o-ambiente-ativo) e a [infraestrutura na AWS](../aws/README.md).
