# Web de projetos e tarefas

## Rodar na raiz do projeto

Após a [instalação](../../README.md#primeira-execução), rode `yarn dev` e abra [127.0.0.1:5180](http://127.0.0.1:5180). Se a [API](../api/README.md) já estiver ativa, use `yarn dev:web`.

Para trabalhar sem a API, pare o Vite e rode `yarn dev:prototype` na mesma porta. Recarregar a página restaura dois projetos e seis tarefas de exemplo.

## Ver na tela uma tarefa criada por evento

Com `yarn aws-local:up` ativo, inicie apenas `yarn dev:web` no host. Em outro terminal, rode `yarn event:publish "Revisar proposta"`. Selecione **Todos os projetos** e atualize a lista após o consumo. Sem um `projectId`, a tarefa fica avulsa.

A Web consulta a API, e o worker grava no mesmo banco. Assim você pode testar o resultado visível de uma operação assíncrona sem expor a fila ao navegador. O botão de adicionar tarefa usa HTTP direto. Para entender em qual etapa uma entrega parou, consulte o [guia do emulador](../../docs/aws-local.md).

## Como a tela recebe os dados

[main.tsx](src/main.tsx) passa um cliente para [TaskScreen](src/task-screen.tsx). O [cliente HTTP](src/task-client.ts) chama `/api/projects` e `/api/tasks`. O [proxy do Vite](vite.config.ts) remove `/api` e encaminha a chamada para `http://127.0.0.1:3000`. Para usar outra porta, rode `API_ORIGIN=http://127.0.0.1:3100 yarn dev:web`.

O [protótipo](src/prototype.ts) implementa a mesma interface no navegador. Os componentes e temas compartilhados ficam em [packages/ui](../../packages/ui).

A tela usa `AppShell` para estruturar a página, `Container` para limitar a largura e `PageHeader` para alinhar a data, o título e o progresso. Veja os [exemplos de layout no Storybook](../../docs/storybook.md#componentes-de-layout).

## Criar e filtrar projetos

[ProjectControls](src/project-controls.tsx) envia o projeto com 1 a 20 tarefas. A tela seleciona o projeto criado. Com o filtro ativo, cada tarefa nova recebe o `projectId` correspondente. Se a resposta se perder, o formulário preserva os IDs para o reenvio. As [stories de projetos](stories/projects.stories.tsx) cobrem criação, filtro e reenvio.

## Testar uma falha e repetir a operação

1. Rode `yarn storybook:dev` e abra o [laboratório](http://127.0.0.1:6006/?path=/story/laborat%C3%B3rio-tarefas--interativo).
2. Marque **Falhar na próxima resposta**, adicione uma tarefa e tente novamente sem mudar o título.
3. Compare os dois IDs no painel **Contrato**. A tela deve reutilizar o ID.

As [stories da tela](stories/tasks.stories.tsx) aparecem em [Telas → Tarefas](http://127.0.0.1:6006/?path=/story/telas-tarefas--preenchida). Para testar só a Web nos três temas, rode `yarn storybook:test apps/web/stories` na raiz. Veja a [configuração do Storybook](../../.storybook/main.ts).

`yarn build:web` gera a aplicação em `apps/web/dist`. Ao servir o build, encaminhe `/api` para a API como no proxy de desenvolvimento.
