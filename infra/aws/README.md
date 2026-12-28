# API e consumidor na AWS

O [template SAM](template.yaml) define duas Lambdas Node.js 24. Ambas usam o mesmo PostgreSQL externo. A API grava projetos e tarefas na própria chamada HTTP. A fila recebe mensagens de um produtor independente.

| Entrada                          | Código                                                  | Arquivo gerado na raiz | Evento de teste                                                     |
| -------------------------------- | ------------------------------------------------------- | ---------------------- | ------------------------------------------------------------------- |
| API Gateway HTTP v2 com IAM      | [api](../../apps/api/src/entrypoints/lambda.ts)         | `dist/api.cjs`         | [http.json](events/http.json) e [project.json](events/project.json) |
| SQS com fila de mensagens mortas | [workers/tasks](../../apps/workers/src/tasks/lambda.ts) | `dist/worker.cjs`      | [sqs.json](events/sqs.json)                                         |

O consumidor recebe até cinco mensagens por lote e informa quais falharam. A fila envia a mensagem para a DLQ após cinco tentativas sem sucesso.

## O que muda entre o emulador e o deploy

O perfil [`aws` do Compose](../local/README.md) permite testar a entrega de uma solicitação sem implantar recursos. O [provisionamento local](../../apps/workers/scripts/provision.ts) e o template SAM têm responsabilidades diferentes.

| Aspecto              | Ambiente local integrado                                    | Template SAM deste projeto                                                     |
| -------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Entrada HTTP         | Servidor Fastify no container `api`                         | API Gateway com IAM e Lambda HTTP                                              |
| Origem das mensagens | Barramento `starter`, regra `task-requested` e fila `tasks` | Fila SQS para um produtor externo. O template não cria EventBridge.            |
| Consumo              | Processo Node consulta a fila e apaga os sucessos           | Mapeamento de origem de eventos entrega lotes à Lambda e trata falhas parciais |
| Visibilidade e DLQ   | 8 segundos e `maxReceiveCount=3`                            | 120 segundos e `maxReceiveCount=5`                                             |
| Persistência         | PostgreSQL do Compose                                       | PostgreSQL existente, acessível pela VPC, com segredo no Secrets Manager       |

As janelas locais mais curtas permitem observar uma reentrega durante o desenvolvimento. Se o produto depender de EventBridge em produção, defina quem provisiona o barramento, a regra, o destino e a política que autoriza a entrega na fila. Ao alterar o contrato, revise os [schemas](../../packages/contracts/src/tasks.ts), os [eventos de exemplo](events), os filtros e a infraestrutura juntos.

O [teste com o emulador](../../docs/aws-local.md) verifica a entrega local. O teste de handlers abaixo verifica os pacotes compilados. Antes do deploy em produção, valide no ambiente de destino a autorização IAM, o acesso ao segredo e ao banco, a concorrência e as novas tentativas com o mapeamento gerenciado.

## Verificar na raiz do projeto

```sh
yarn compose up -d --wait
yarn build:lambdas
yarn smoke:lambda
```

O teste chama os handlers compilados no mesmo [schema de teste do PostgreSQL](../../packages/database/README.md#testes). Também cobre o [evento do EventBridge dentro de uma mensagem SQS](events/sqs-eventbridge.json).

Com a CLI do SAM instalada, valide o template com `sam validate --lint --region us-east-1 --template-file infra/aws/template.yaml`.

## Como evitar diferenças acidentais entre ambientes

Mantenha o [RPM do emulador](../local/Dockerfile.emulator), o [provisionamento local](../../apps/workers/scripts/provision.ts), as [migrações](../../packages/database/drizzle) e o [SAM](template.yaml) versionados junto do código. O Compose não lê o estado da conta AWS. Se alguém mudar a fila pelo console, a configuração local continuará igual. Registre a mudança na infraestrutura como código e reproduza no perfil local o comportamento relevante para o teste.

Ao revisar uma alteração, compare o contrato de entrada, o filtro, a política de reentrega e o destino das falhas. Preserve as diferenças intencionais da tabela. Para testar o caminho completo antes de integrar a branch, use `yarn smoke:aws-local` em uma máquina com Docker.

## Antes do deploy

Prepare o PostgreSQL e aplique as [migrações](../../packages/database/drizzle). Informe as sub-redes privadas em `PrivateSubnetIds`, o grupo de segurança em `LambdaSecurityGroupId` e o ARN do segredo com o campo `url` em `DatabaseSecretArn`.

O [guia de implantação](../../docs/aws.md) detalha a rede, as permissões, os custos e a verificação das saídas `ApiUrl`, `QueueUrl` e `DeadLetterQueueUrl`.
