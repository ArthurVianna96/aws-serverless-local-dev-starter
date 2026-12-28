# API e consumidor de tarefas na AWS

O [template SAM](../infra/aws/template.yaml) oferece duas entradas para criar uma tarefa. Um cliente HTTP recebe uma resposta síncrona. Um produtor de eventos envia uma mensagem à SQS e consulta o resultado depois. Cada caminho executa o mesmo caso de uso uma vez por chamada ou entrega. A API grava diretamente no banco. Não há publicação implícita na fila.

```mermaid
flowchart TD
    Client["Cliente com SigV4"] --> Gateway["HTTP API v2"]
    Gateway --> Api["Lambda Fastify"]
    Producer["Produtor"] --> Queue["SQS padrão"]
    Queue -->|Lote de até 5| Worker["Lambda consumidora"]
    Queue -->|Falhas repetidas| DLQ["Fila de mensagens mortas"]
    Api --> DB["PostgreSQL"]
    Worker --> DB
```

## Primeiro exercício, sem conta AWS

Na raiz do projeto, após a instalação das dependências, execute os comandos abaixo.

```sh
yarn compose up -d --wait
yarn build:lambdas
yarn smoke:lambda
sam validate --lint --region us-east-1 --template-file infra/aws/template.yaml
```

O [build das Lambdas](../scripts/build-lambdas.mjs) gera `dist/api.cjs` e `dist/worker.cjs` a partir da [API](../apps/api/src/entrypoints/lambda.ts) e do [consumidor](../apps/workers/src/tasks/lambda.ts). O teste usa o mesmo schema temporário do PostgreSQL para [tarefas](../infra/aws/events/http.json), [projetos](../infra/aws/events/project.json), [SQS direta](../infra/aws/events/sqs.json) e [EventBridge via SQS](../infra/aws/events/sqs-eventbridge.json). A validação do template é opcional e exige a SAM CLI.

O [perfil local do Compose](aws-local.md) usa EventBridge para testar o roteamento até a fila. O SAM mantém a entrada SQS direta. Se adotar EventBridge em produção, inclua o barramento, a regra, o destino e a política da fila no template e valide os dois formatos na conta de desenvolvimento.

## Limite do exemplo web

O SAM entrega o backend. A UI em `apps/web` usa URLs relativas em `/api`. Em desenvolvimento o Vite encaminha as chamadas ao Fastify. A API implantada exige assinatura SigV4. Para hospedar a UI, defina o login e use um backend intermediário que valide a sessão e assine as chamadas ou configure um autorizador apropriado para usuários da web. Mantenha credenciais da AWS fora do JavaScript do navegador. O template não cria esse intermediário nem hospeda o frontend.

## Antes de implantar

O exemplo cria HTTP API, duas Lambdas Node.js 24, papéis de execução, dois grupos de logs com retenção de 14 dias, uma fila, sua DLQ e o mapeamento da fila para o consumidor. **Há cobrança por uso.** RDS, NAT, endpoints de interface e outros recursos externos podem manter custos mesmo sem tráfego.

Prepare os recursos a seguir na mesma região.

- **PostgreSQL** em rede privada, por exemplo RDS. Permita conexões na porta do banco a partir do grupo das Lambdas. Use o hostname que consta no certificado. O runtime carrega as CAs da Amazon com `NODE_EXTRA_CA_CERTS=/var/runtime/ca-cert.pem`.
- **Sub-redes privadas e grupo de segurança** para as funções, na VPC com acesso ao banco. Habilite o acesso HTTPS ao Secrets Manager por um endpoint de interface com DNS privado e entrada TCP 443 a partir das funções, ou por uma rota de saída via NAT.
- **Secrets Manager** com um segredo para a aplicação. O campo `url` contém uma URL PostgreSQL sem parâmetros na URL, por exemplo `{"url":"postgresql://app:senha-ficticia@HOST:5432/tasks"}`. Codifique caracteres especiais da senha na URL. O template usa o ARN completo e autoriza a leitura desse segredo. Se uma chave KMS própria o proteger, conceda `kms:Decrypt` nessa chave aos papéis de execução e revise a política da chave.
- **Migrações** com um usuário separado que possa alterar o esquema. Em um executor com acesso ao banco, aplique as migrações compatíveis antes de liberar a nova versão. O usuário das Lambdas precisa apenas das operações de dados usadas pela aplicação.

## Implantação opcional

Use credenciais temporárias na conta de desenvolvimento. Na raiz de uma cópia limpa, sem `.env` local ou `DATABASE_URL` herdada, defina `AWS_REGION`, `MIGRATION_SECRET_ARN`, `APP_SECRET_ARN`, `PRIVATE_SUBNET_IDS` (IDs separados por vírgula, sem espaços) e `LAMBDA_SG_ID`. O segredo de migração segue o mesmo formato do segredo da aplicação. No executor de migrações, configure `NODE_EXTRA_CA_CERTS` com o caminho local do [bundle de CAs do RDS](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/UsingWithRDS.SSL.html).

```sh
aws sts get-caller-identity
NODE_ENV=production DATABASE_SECRET_ARN="$MIGRATION_SECRET_ARN" yarn db:migrate
```

Após a migração, no executor de deploy, gere os artefatos do mesmo commit. Para `yarn check`, disponibilize um PostgreSQL de testes em `TEST_DATABASE_URL`. A SAM CLI empacota o conteúdo de `dist/`. Confira o conjunto de alterações antes de confirmar.

```sh
yarn check
sam deploy --template-file infra/aws/template.yaml \
  --stack-name tasks-dev --region "$AWS_REGION" \
  --capabilities CAPABILITY_IAM --resolve-s3 --confirm-changeset \
  --parameter-overrides "PrivateSubnetIds=$PRIVATE_SUBNET_IDS" \
    "LambdaSecurityGroupId=$LAMBDA_SG_ID" "DatabaseSecretArn=$APP_SECRET_ARN"
```

## Como conferir a integração

1. Copie os outputs `ApiUrl`, `QueueUrl` e `DeadLetterQueueUrl`. A HTTP API publica `GET /projects`, `POST /projects`, `GET /projects/{id}`, `GET /tasks`, `POST /tasks`, `GET /tasks/{id}` e `POST /tasks/{id}/complete`. No Postman use **AWS Signature**, serviço `execute-api`, região da stack e credenciais temporárias com `execute-api:Invoke`. Teste também uma consulta sem assinatura e confirme a recusa.
2. Para testar o outro caminho, defina `QUEUE_URL` com o output da fila principal. Um produtor com `sqs:SendMessage` envia apenas o corpo da mensagem. O Lambda monta o envelope `Records` automaticamente.

```sh
aws sqs send-message --region "$AWS_REGION" --queue-url "$QUEUE_URL" \
  --message-body '{"type":"TaskRequested.v1","data":{"id":"70dfb4fb-8c0b-4b30-b373-de4f2c616d96","title":"Revisar proposta"}}'
```

3. Após o consumo, consulte `GET /tasks/70dfb4fb-8c0b-4b30-b373-de4f2c616d96` na API. Reenvie a mesma mensagem e confirme que existe uma única tarefa. Use outro UUID para um teste independente.

O consumidor reporta os IDs das mensagens com erro via `batchItemFailures`. A fila volta a disponibilizá-las após a janela de visibilidade de 120 segundos. Depois de cinco recebimentos sem sucesso, a SQS pode movê-las para a DLQ. Se a invocação inteira falhar, o lote todo pode reaparecer. Acompanhe a idade das mensagens e configure alarmes para a DLQ antes de atender usuários reais.

As duas funções usam pools de até duas conexões **por ambiente de execução**. O mapeamento limita o consumo da fila a duas invocações simultâneas. Dimensione a concorrência da API conforme a capacidade do PostgreSQL e avalie RDS Proxy para picos. IAM controla o acesso às rotas. Se houver múltiplos clientes, acrescente autorização de acesso aos dados de cada cliente.

## Remoção

Pare os produtores e confira mensagens pendentes, DLQ e logs antes de remover uma stack descartável. A remoção pode descartar esses dados. Após conferir a conta e a região, use `sam delete --stack-name tasks-dev --region "$AWS_REGION"`. O banco, as migrações, a rede e os segredos externos permanecem. Revise também o bucket de artefatos do SAM antes de decidir sobre sua limpeza.

## Referências

- [IAM e SigV4 para HTTP APIs](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-access-control-iam.html)
- [Lambda com SQS e fila de mensagens mortas](https://docs.aws.amazon.com/lambda/latest/dg/services-sqs-configure.html) e [resposta parcial de lotes](https://docs.aws.amazon.com/lambda/latest/dg/services-sqs-errorhandling.html)
- [TLS entre Lambda e RDS](https://docs.aws.amazon.com/lambda/latest/dg/services-rds.html) e [endpoint privado do Secrets Manager](https://docs.aws.amazon.com/secretsmanager/latest/userguide/vpc-endpoint-overview.html)
