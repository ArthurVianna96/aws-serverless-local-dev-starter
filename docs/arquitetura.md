# Como ler o projeto

## Onde começar

| Quero alterar                                     | Onde procurar                                         |
| ------------------------------------------------- | ----------------------------------------------------- |
| Como uma aplicação inicia                         | [apps](../apps/README.md)                             |
| Uma regra ou caso de uso de uma funcionalidade    | [packages/features](../packages/features/README.md)   |
| A coordenação entre funcionalidades               | [packages/workflows](../packages/workflows/README.md) |
| A conexão, as tabelas ou uma migração             | [packages/database](../packages/database/README.md)   |
| O formato de uma requisição, resposta ou mensagem | [packages/contracts](../packages/contracts/src)       |

## Feature ou workflow

Em [tasks](../packages/features/src/tasks), `domain/` define as regras da tarefa, `application/` reúne casos de uso e portas, e `adapters/postgres/` implementa a persistência. A [rota HTTP](../apps/api/src/http/routes/tasks.ts) e o [consumidor SQS](../apps/workers/src/tasks/consumer.ts) chamam `tasks.create`. O serviço decide se um pedido repetido devolve a tarefa existente ou gera conflito.

A cada `POST /projects`, o [workflow](../packages/workflows/src/create-project-with-tasks.ts) abre uma transação do Drizzle. Ele cria os serviços de [projetos](../packages/features/src/projects/application/projects.ts) e [tarefas](../packages/features/src/tasks/application/tasks.ts) com o mesmo `tx`. Se a segunda tarefa conflitar, o PostgreSQL desfaz a primeira tarefa e o projeto.

```mermaid
flowchart LR
    Web["Web"] --> HTTP["Fastify"]
    HTTP -->|POST /projects| Flow["Criar projeto com tarefas"]
    Flow --> Projects["projects.create"]
    Flow --> Tasks["tasks.create"]
    HTTP -->|POST /tasks| Tasks
    SQS["Worker local ou Lambda SQS"] --> Tasks
    Projects --> Pg["PostgreSQL"]
    Tasks --> Pg
```

Os apps recebem chamadas HTTP e eventos. Cada serviço escolhe seu adaptador no próprio arquivo e executa os casos de uso pela porta do repositório. Os workflows combinam serviços pelas entradas públicas das features. Os [testes de arquitetura](../scripts/architecture.test.mjs) verificam essas dependências.

## Pontos de entrada do backend

| Arquivo                                                                     | Responsabilidade                                        |
| --------------------------------------------------------------------------- | ------------------------------------------------------- |
| [apps/api/src/entrypoints/server.ts](../apps/api/src/entrypoints/server.ts) | Abrir a porta HTTP e encerrar o servidor                |
| [apps/api/src/entrypoints/lambda.ts](../apps/api/src/entrypoints/lambda.ts) | Encaminhar eventos do API Gateway ao Fastify            |
| [apps/workers/src/tasks/lambda.ts](../apps/workers/src/tasks/lambda.ts)     | Entregar o lote da Lambda ao consumidor SQS             |
| [apps/workers/src/tasks/worker.ts](../apps/workers/src/tasks/worker.ts)     | Consultar a fila local e confirmar entregas processadas |

[app.ts](../apps/api/src/app.ts) cria o Fastify e registra cada [grupo de rotas](../apps/api/src/http/routes) como plugin. Os serviços e o workflow entram pelas [opções de `app.register`](../apps/api/README.md#adicionar-rotas). O servidor carrega [openapi.ts](../apps/api/src/http/openapi.ts) em desenvolvimento. O worker local e a Lambda SQS usam [consumer.ts](../apps/workers/src/tasks/consumer.ts) para validar a mensagem e chamar o serviço de tarefas. Os pontos de entrada usam [openServices](../packages/features/src/index.ts). O [pacote database](../packages/database/README.md) gerencia as conexões.

## Onde fica cada decisão

| Mudança                               | Código                                                                                                   | Verificação                                                                       |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Alterar uma rota HTTP                 | [Tarefas](../apps/api/src/http/routes/tasks.ts) ou [projetos](../apps/api/src/http/routes/projects.ts)   | [Testes da API](../apps/api/tests) e rotas do [SAM](../infra/aws/template.yaml)   |
| Aceitar outro formato de evento       | [Contratos](../packages/contracts/src/tasks.ts) e [adaptador SQS](../apps/workers/src/tasks/consumer.ts) | Lote misto com mensagens válidas e inválidas                                      |
| Impedir alterações por reenvio        | [Serviço de tarefas](../packages/features/src/tasks/application/tasks.ts)                                | Repetição produz 200 ou conflito 409                                              |
| Mudar a regra de título               | [Domínio](../packages/features/src/tasks/domain/task.ts)                                                 | Compatibilidade com Zod e banco                                                   |
| Mudar uma consulta                    | [Adaptador PostgreSQL](../packages/features/src/tasks/adapters/postgres/index.ts)                        | [Contrato do repositório](../packages/features/tests/task-repository.contract.ts) |
| Mudar as etapas de criação do projeto | [Workflow](../packages/workflows/README.md)                                                              | Falha parcial e reenvio concorrente                                               |
| Mudar a interação na tela             | [Cliente](../apps/web/src/task-client.ts) e [formulário](../apps/web/src/project-controls.tsx)           | [Stories de projetos](../apps/web/stories/projects.stories.tsx)                   |

## Um caso real de concorrência

Duas requisições com o mesmo ID podem começar antes que uma delas termine. Consultar e depois inserir abriria uma janela de corrida. O PostgreSQL decide pelo índice único da chave primária. O adaptador tenta `INSERT ... ON CONFLICT DO NOTHING RETURNING`. O serviço lê o registro existente apenas quando perde a disputa.

- Mesmo projeto e título após remoção dos espaços externos preservam os dados e a data original. Uma conclusão anterior também é preservada.
- Título ou projeto diferente produz `TaskConflict`. A rota traduz para 409. O consumidor inclui o registro nas falhas parciais.
- `markCompleted` usa `COALESCE(completed_at, ...)` em uma atualização. Duas conclusões não trocam a data da primeira.
- O ID da tarefa é a chave de negócio das duas entradas. O `messageId` da SQS identifica o item a tentar novamente.

Isso protege a escrita desta tarefa. Se uma versão futura também enviar e-mail ou publicar eventos, ela precisará tratar a falha entre gravar e enviar. Uma opção é gravar um evento em uma tabela outbox na mesma transação da tarefa, publicá-lo por um processo separado e deduplicar no consumidor. O exemplo atual não realiza esse segundo efeito.

## O que roda fisicamente

| Parte            | Desenvolvimento local                                                   | Referência AWS                                                                |
| ---------------- | ----------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Frontend         | Vite em 5180, proxy local de `/api`                                     | Build estático em `apps/web/dist`. Hospedagem e login são escolhas do produto |
| HTTP             | Processo Node em 3000 com `app.listen`                                  | API Gateway HTTP v2 → Lambda usando `@fastify/aws-lambda`                     |
| Eventos          | Arquivo com `event:local` ou perfil `aws` com EventBridge, SQS e worker | SQS padrão → event source mapping → Lambda, com DLQ                           |
| Persistência     | PostgreSQL 17 no Compose                                                | PostgreSQL externo em rede privada, por exemplo RDS                           |
| Composição       | `apps/api/.env` validado pelo Zod                                       | Variáveis do SAM e URL do banco recuperada do Secrets Manager                 |
| Validação visual | [Storybook](storybook.md) em 6006 para componentes e telas              | O build do Storybook fica fora do pacote Lambda                               |

O caminho HTTP da criação grava diretamente no repositório. O evento SQS é uma segunda origem da mesma operação. **Nenhuma rota publica implicitamente uma mensagem.** O projeto evita um endpoint privado de teste por Lambda. Para exercitar um handler isolado use [os eventos JSON](../infra/aws/events) ou `app.inject()`.

O [consumidor SQS](../apps/workers/src/tasks/consumer.ts) aceita `TaskRequested.v1` diretamente ou no campo `detail` do [envelope EventBridge](../apps/workers/src/tasks/eventbridge.ts). Ele confere a origem e o tipo antes de chamar o serviço. Cada registro inválido entra em `batchItemFailures`.

`yarn event:local` processa um arquivo e encerra. No [perfil aws](aws-local.md), o [worker](../apps/workers/src/tasks/worker.ts) recebe lotes da fila e apaga os sucessos com o recibo da entrega. Na [AWS](aws.md), o mapeamento da Lambda faz a confirmação. Valide IAM, rede e concorrência da Lambda no ambiente de destino.

### Configurações do backend

| Variável                               | Padrão                | Efeito                                                                |
| -------------------------------------- | --------------------- | --------------------------------------------------------------------- |
| `NODE_ENV`                             | `development`         | Em produção usa TLS com validação de certificado                      |
| `DATABASE_URL` / `DATABASE_SECRET_ARN` | Ausentes              | Defina exatamente uma das duas                                        |
| `PG_POOL_MAX`                          | 5                     | Limite por processo. O SAM usa 2 por ambiente de execução             |
| `HOST` / `PORT`                        | `127.0.0.1` / `3000`  | Servidor local. Ajuste `API_ORIGIN` no processo Vite se a porta mudar |
| `LOG_LEVEL`                            | `info`                | Configure `silent` para silenciar o logger HTTP                       |
| `TEST_DATABASE_URL`                    | PostgreSQL do Compose | Permite usar outro servidor para os schemas de teste                  |

A [API](../apps/api/src/config/env.ts) e a [conexão PostgreSQL](../packages/database/src/env.ts) validam suas variáveis separadamente. O Vite lê `API_ORIGIN` do ambiente do processo de desenvolvimento, fora do bundle de navegador. Nenhuma credencial de banco é enviada à UI. A configuração Node é lida ao iniciar. Em Lambda, o pool e o segredo são reutilizados entre invocações quentes. Planeje renovação de conexões e rotação de segredos conforme os requisitos do produto.

## Se a nuvem mudar

O contrato de criação pode chegar por outro mecanismo. Um consumidor Pub/Sub, por exemplo, extrairia a mensagem, validaria seu conteúdo, chamaria `tasks.create` e traduziria o resultado para a confirmação específica desse transporte. Não reutilize `batchItemFailures` fora da integração SQS. Se o banco continuar PostgreSQL, o adaptador Drizzle permanece e a configuração de conexão muda. A definição de rede, permissões e implantação é específica do provedor.
