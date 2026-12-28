# Fastify Hexagonal Starter

O objetivo deste boilerplate em TypeScript é tornar o desenvolvimento local de aplicações serverless tão simples quanto o de uma API tradicional. Cada pessoa da equipe pode reproduzir uma falha e testar a correção na própria branch, sem publicar uma Lambda a cada tentativa nem depender de um ambiente compartilhado.

**Você escolhe quanta infraestrutura precisa para testar cada mudança.** Com a arquitetura hexagonal, a API Fastify e o consumidor de eventos compartilham a mesma regra de negócio. Para depurar a criação de uma tarefa, bastam a API local e o banco. Para verificar se o evento chega ao consumidor, use o AWS Emulator para reproduzir o caminho pelo EventBridge e pela SQS.

[Primeira execução](#primeira-execução) · [Escolha o que testar](#escolha-o-que-testar) · [Testar com AWS Emulator](#testar-com-aws-emulator) · [O que manter](#o-que-manter-no-seu-projeto) · [Mapa do monorepo](#mapa-do-monorepo)

## Por que este projeto existe

Ao depurar uma API local, você pode colocar um ponto de parada na rota, repetir a requisição e acompanhar a gravação no banco. Em um fluxo serverless, parte do comportamento depende da infraestrutura. Um ponto de parada na Lambda só ajuda se o evento chegar até ela.

Imagine que você solicitou a criação de uma tarefa por evento e ela nunca apareceu na tela. A regra do EventBridge pode ter ignorado o evento, a mensagem pode estar na SQS à espera do worker ou a gravação no PostgreSQL pode ter falhado. Passar um JSON ao consumidor testa como ele processa a mensagem. Publicar o evento no emulador permite verificar também se a regra o encaminha à fila.

Investigar cada hipótese na nuvem leva tempo e pode gerar custos. Em um ambiente compartilhado, o deploy de um colega pode substituir a versão que você está depurando. Outro consumidor pode receber a mensagem que você acabou de enviar. Com banco e filas locais, você pode [parar o worker e publicar uma mensagem](docs/aws-local.md#manter-o-ambiente-ativo) sem interromper os testes da equipe.

## Escolha o que testar

Depois de [instalar as dependências](#primeira-execução), escolha o teste que responde à sua dúvida e rode os comandos na raiz do projeto.

| O que você quer descobrir?                            | Como testar                                                                                                | O que observar                                                                                                                                        |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Como a tela reage a uma falha?                        | Rode `yarn storybook:dev` e [simule um erro](docs/storybook.md#simular-uma-falha).                         | A tela exibe o erro e preserva o título digitado.                                                                                                     |
| A regra evita tarefas duplicadas?                     | Com o banco migrado, rode `yarn dev:api` e envie o mesmo `POST /tasks` duas vezes pelo Swagger ou Postman. | Com um ID novo, a primeira chamada retorna `201` e a segunda, `200`.                                                                                  |
| O consumidor entende o evento?                        | Com o banco migrado, rode `yarn event:local` para processar um [lote salvo](infra/aws/events/sqs.json).    | O consumidor grava a tarefa e devolve `batchItemFailures` vazio, sem passar pela fila.                                                                |
| O evento chega ao worker?                             | Com a porta 3000 livre, rode `yarn aws-local:up` e depois `yarn event:publish`.                            | Na [execução com o emulador](#testar-com-aws-emulator), `GET /tasks/:id` retorna a tarefa após o processamento.                                       |
| O que acontece se o banco cair?                       | Rode `yarn smoke:aws-local`.                                                                               | A fila entrega a mensagem de novo e a tarefa aparece após a recuperação do banco. O teste também cobre duplicatas e a fila de mensagens mortas (DLQ). |
| Os pacotes das Lambdas aceitam os eventos de exemplo? | Com o PostgreSQL ativo, rode `yarn build:lambdas && yarn smoke:lambda`.                                    | O teste invoca os dois handlers compilados e confere os dados gravados.                                                                               |

A Web cria projetos e tarefas pela API. **`POST /tasks` grava a tarefa diretamente no banco.** Para investigar a entrega por evento, publique com `yarn event:publish` e use a API apenas para consultar o resultado. Assim, a criação por HTTP não encobre uma falha na fila.

```mermaid
flowchart TD
    Web["Web ou Postman"] --> API["Fastify · POST /tasks"]
    CLI["yarn event:publish"] --> Bus
    subgraph Local["AWS Emulator"]
        Bus["EventBridge · regra task-requested"] --> Queue["SQS · tasks"]
        Queue -->|Após falhas repetidas| DLQ["SQS · tasks-dlq"]
    end
    Queue --> Worker["Worker Node.js"]
    Worker --> Consumer["Consumidor de tarefas"]
    JSON["yarn event:local"] --> Consumer
    Consumer --> Create["tasks.create"]
    API --> Create
    Create --> PG[("PostgreSQL")]
```

## O que a arquitetura resolve

A [rota HTTP](apps/api/src/http/routes/tasks.ts) e o [consumidor SQS](apps/workers/src/tasks/consumer.ts) chamam o mesmo caso de uso, `tasks.create`. Se você mudar a regra de criação, pode [depurá-la pela API local](apps/api/README.md#quando-depurar-por-http) com recarga automática. Se mudar o filtro do EventBridge, publique um evento no emulador para verificar se a mensagem chega à fila.

O [serviço de tarefas](packages/features/src/tasks/application/tasks.ts) decide se o pedido é novo, repetido ou conflitante. Os adaptadores de entrada traduzem essa decisão para cada protocolo. A API responde com um status HTTP. O consumidor identifica as mensagens que falharam para que a fila possa entregá-las de novo.

No [teste de integração](tests/tasks.integration.test.ts), o consumidor recebe duas mensagens com a mesma tarefa. Depois, um cliente envia os mesmos dados por HTTP. Ao final, há uma única tarefa no banco.

O serviço define uma porta de saída, a interface `TaskRepository`, com as operações de que precisa. O [adaptador PostgreSQL](packages/features/src/tasks/adapters/postgres/index.ts) implementa essa interface com Drizzle. Você pode mudar a consulta que busca uma tarefa sem alterar a rota, o consumidor ou a regra de reenvio.

Quando uma operação envolve várias funcionalidades, um [workflow](packages/workflows/README.md) coordena os serviços. Em `POST /projects`, o projeto e as tarefas iniciais compartilham uma transação. Se a segunda tarefa gerar conflito, o banco desfaz a criação da primeira e do projeto.

![A API e o worker chamam tasks.create. Para criar um projeto com tarefas, a API usa um workflow que coordena os dois serviços na mesma transação. Os repositórios gravam no PostgreSQL.](docs/arquitetura.svg)

## O que manter no seu projeto

Ao substituir projetos e tarefas pelas funcionalidades do seu domínio, decida separadamente o que publicar em produção e o que manter para desenvolvimento e testes.

- Coloque as regras de cada [funcionalidade](packages/features/README.md) no domínio e nos serviços. Use um workflow quando precisar coordenar várias funcionalidades.
- Use a API para consultas e operações que exigem resposta imediata. A interface Web é opcional.
- Use o worker para processar mensagens da fila. Ele pode rodar sem a API.

Se a aplicação em produção consumir apenas eventos, você pode [publicar só o worker](apps/README.md#publicar-só-o-worker) e manter a API local para depurar os serviços e consultar os resultados. Para testar uma etapa isolada, [reproduza o evento que ela recebe](apps/README.md#preciso-criar-um-endpoint-para-cada-lambda).

Se mudar de provedor, preserve os casos de uso e [adapte o transporte e a infraestrutura](docs/arquitetura.md#se-a-nuvem-mudar).

## Primeira execução

Use Node.js 24 a partir de 24.9, Corepack, Yarn 4 e Docker Compose. Rode os comandos na raiz. Para o desenvolvimento diário, basta subir o PostgreSQL e executar a API e a Web no host. Se já existir um `apps/api/.env`, valide o destino de `DATABASE_URL` antes da migração.

```sh
corepack enable
yarn install --immutable
cp -n apps/api/.env.example apps/api/.env
yarn compose up -d --wait
yarn db:migrate
yarn dev
```

O [Compose](infra/local/README.md) sobe o PostgreSQL 17 em `127.0.0.1:5439`. A migração de projetos mantém as tarefas anteriores sem projeto. Para encerrar, pare `yarn dev` e rode `yarn compose down`. Os dados ficam no volume.

Se já usa Yarn Classic global, pode substituir `yarn` por `corepack yarn` e pular `corepack enable`. A versão vem de `packageManager` no [package.json](package.json).

## Experimente

1. Abra a [Web](http://127.0.0.1:5180). Em **Novo projeto**, cadastre duas tarefas. A próxima tarefa que você adicionar entra no projeto selecionado. Em **Todos os projetos**, ela fica avulsa.
2. Use o [Swagger UI](http://127.0.0.1:3000/docs/) ou [apps/api/examples/tasks.http](apps/api/examples/tasks.http) para repetir o `POST /projects`. Os mesmos IDs, nome e tarefas na mesma ordem retornam o projeto existente. Trocar o nome mantendo o ID gera 409.
3. Rode `yarn event:local` duas vezes em outro terminal. Em **Todos os projetos**, atualize a lista. A tarefa do arquivo SQS aparece uma vez. Esse comando usa o mesmo banco da API e dispensa o emulador.
4. Rode `yarn smoke:http` para testar a criação e o reenvio pelo proxy do Vite. O teste deixa um projeto e tarefas no banco local.

## Testar com AWS Emulator

Com as dependências instaladas e o Docker ativo, rode `yarn smoke:aws-local` para uma verificação automática. O [teste](scripts/smoke-aws.mjs) escolhe portas livres, usa seu próprio projeto Compose e remove os recursos de teste ao final. Ele pausa o worker, publica a mesma tarefa duas vezes e confere que, após a retomada, apenas uma tarefa aparece na API. A primeira execução requer internet para baixar as imagens e o emulador. Não é preciso configurar uma conta AWS.

Para acompanhar uma entrega manualmente, pare `yarn dev` para liberar a porta 3000. Execute os comandos abaixo na raiz.

```sh
yarn aws-local:up
yarn compose --profile aws logs probe
ID=$(node -p 'crypto.randomUUID()')
yarn event:publish "Revisar proposta" "$ID"
curl -i "http://127.0.0.1:3000/tasks/$ID"
```

Procure `PASS EventBridge -> SQS` no log do `probe`. Ele testa a regra com eventos próprios. Na sua publicação, `eventId` indica que o barramento aceitou o evento. Consulte a API com o **ID da tarefa**. Um `404` inicial é possível enquanto o worker processa a mensagem. Repita o GET até obter `200` com o título enviado ou confira `yarn compose --profile aws logs --tail=30 worker`.

Rode `yarn dev:web` em outro terminal para consultar as tarefas pela tela. Ao terminar, `yarn aws-local:down` encerra o ambiente, preserva os dados do PostgreSQL e descarta as mensagens pendentes. Veja [como os containers se relacionam](infra/local/README.md) e [como investigar falhas](infra/local/README.md#publiquei-a-tarefa-e-ela-não-apareceu).

### O que ainda precisa ser validado na AWS

No ambiente local, o AWS Emulator reproduz as APIs de EventBridge e SQS usadas no exemplo. Um worker Node.js lê a fila e chama o consumidor. Na AWS, o mapeamento entre a fila e a Lambda lê as mensagens em lotes e invoca a função.

O [template SAM](infra/aws/README.md) provisiona API Gateway, duas Lambdas, SQS e DLQ. Ele espera um produtor externo e **não cria o barramento nem a regra do EventBridge**. Antes de publicar, confira a origem dos eventos, as permissões IAM, a conectividade na VPC e o comportamento das Lambdas sob concorrência.

## Explorar a interface sem backend

- `yarn storybook:dev` abre o catálogo em [127.0.0.1:6006](http://127.0.0.1:6006). Veja os [layouts](docs/storybook.md#componentes-de-layout), a [criação de projetos](http://127.0.0.1:6006/?path=/story/telas-projetos--criar-e-filtrar) e o [laboratório de falhas](http://127.0.0.1:6006/?path=/story/laborat%C3%B3rio-tarefas--interativo).
- `yarn dev:prototype` usa a porta 5180 com dados de exemplo no navegador. Pare o Vite anterior antes de iniciar. Recarregar a página restaura os dados.

## Mapa do monorepo

| Caminho                                            | Responsabilidade                                                            |
| -------------------------------------------------- | --------------------------------------------------------------------------- |
| [apps](apps/README.md)                             | Execução local e publicação de cada aplicação                               |
| [apps/api](apps/api/README.md)                     | Rotas Fastify, servidor HTTP local, OpenAPI e Lambda HTTP                   |
| [apps/workers](apps/workers/README.md)             | Consumidores e Lambdas de eventos por funcionalidade, com SQS e EventBridge |
| [apps/web](apps/web/README.md)                     | Telas React, cliente HTTP, protótipo e stories                              |
| [packages/features](packages/features/README.md)   | Domínio, serviços, portas e adaptadores de persistência                     |
| [packages/workflows](packages/workflows/README.md) | Coordenação de serviços de diferentes funcionalidades                       |
| [packages/database](packages/database/README.md)   | Conexões, schema compartilhado, migrações e isolamento dos testes           |
| [packages/contracts](packages/contracts/src)       | Schemas Zod para HTTP, mensagens e Web                                      |
| [packages/ui](packages/ui)                         | Componentes compartilhados, temas e stories                                 |
| [.storybook](.storybook/main.ts)                   | Catálogo único de componentes, telas e laboratório                          |
| [infra/aws](infra/aws/README.md)                   | Template SAM e eventos de exemplo para as Lambdas                           |
| [infra/local](infra/local/README.md)               | Compose com PostgreSQL e perfil opcional do AWS Emulator                    |
| [tests](tests/tasks.integration.test.ts)           | Integração entre o consumidor SQS e a API HTTP                              |
| [.github/workflows](.github/workflows/ci.yml)      | Testes com PostgreSQL e Chromium em cada PR                                 |

## Guias para adaptar o projeto

- [Arquitetura e divisão por funcionalidade](docs/arquitetura.md) relaciona o código local, a execução na nuvem e os contratos.
- [Desenvolvimento de UI com Storybook](docs/storybook.md) mostra como explorar o catálogo, o protótipo e o laboratório de falhas.
- [API, testes e diagnóstico](docs/testes.md) explica os resultados esperados e como reproduzir erros.
- [AWS Emulator no Docker Compose](docs/aws-local.md) explica como publicar, acompanhar a entrega, isolar ambientes e verificar a DLQ.
- [AWS com SAM](docs/aws.md) descreve implantação opcional, pré-requisitos, limites e custos.

## Verificar antes de um PR

```sh
yarn compose up -d --wait
yarn check
yarn storybook:build
yarn storybook:test
```

O [biome.json](biome.json) exige chaves nas condicionais. O formatter coloca o corpo em linhas separadas. A [regra local de espaçamento](scripts/biome/blank-lines.js) exige uma linha em branco entre blocos, funções, classes, exports e antes de `return` e `throw`. Imports consecutivos e declarações simples podem ficar agrupados. A regra também separa métodos de classe.

Use `yarn format` para aplicar as chaves e inserir as linhas em branco indicadas pelo plugin. Comentários que documentam uma função ficam junto dela. Para formatar uma pasta, rode `yarn format apps/api/src`. Use `yarn lint` para conferir sem gravar.

`yarn storybook:test` instala o Chromium headless do Playwright se faltar. Em Linux, use `yarn browser:install --with-deps` para instalar também as bibliotecas do sistema.

`yarn check` verifica a formatação, os limites entre pacotes e os tipos. Também roda as suítes do backend, compila os três apps e testa os handlers Lambda. `yarn test:watch` é o atalho para trabalhar nos casos de uso. O [CI](.github/workflows/ci.yml) inclui as verificações de navegador e valida a configuração do Compose nos dois modos. Quando alterar a mensageria, rode também `yarn smoke:aws-local`. Essa execução fica fora do CI atual.

**Escopo.** O exemplo possui projetos e tarefas compartilhados e não implementa identidade de usuário. O servidor de desenvolvimento escuta em loopback. A referência AWS protege o backend com IAM e usa um banco existente. Defina a identidade e as regras de acesso aos dados antes de expor uma aplicação real. Não há deploy automático.
