# Storybook de componentes e telas

Na raiz, rode `yarn storybook:dev` e abra [127.0.0.1:6006](http://127.0.0.1:6006). O catálogo usa dados simulados e funciona sem a API.

| Seção                                                                                        | O que explorar                                               | Stories                                         |
| -------------------------------------------------------------------------------------------- | ------------------------------------------------------------ | ----------------------------------------------- |
| [Fundamentos](http://127.0.0.1:6006/?path=/story/fundamentos-cores-e-temas--paleta)          | Cores e comparação de temas                                  | [UI](../packages/ui/stories/foundations)        |
| [Layout](http://127.0.0.1:6006/?path=/story/layout-appshell--biblioteca)                     | AppShell, Container, Grid, PageHeader e Stack                | [UI](../packages/ui/stories/layout)             |
| [Componentes](http://127.0.0.1:6006/?path=/story/componentes-a%C3%A7%C3%B5es-button--pronto) | Ações, formulários, feedback, indicadores e listas           | [UI](../packages/ui/stories/components)         |
| [Telas → Tarefas](http://127.0.0.1:6006/?path=/story/telas-tarefas--preenchida)              | Lista de tarefas, carregamento, erros e recuperação          | [Web](../apps/web/stories/tasks.stories.tsx)    |
| [Telas → Projetos](http://127.0.0.1:6006/?path=/story/telas-projetos--criar-e-filtrar)       | Criação com tarefas, filtro e reenvio após perder a resposta | [Web](../apps/web/stories/projects.stories.tsx) |
| [Laboratório](http://127.0.0.1:6006/?path=/story/laborat%C3%B3rio-tarefas--interativo)       | Latência, falhas e inspeção das chamadas HTTP simuladas      | [Web](../apps/web/stories/task-lab.stories.tsx) |

## Configuração na raiz

[main.ts](../.storybook/main.ts) carrega os addons e busca `*.stories.tsx` em `packages/ui/stories` e `apps/web/stories`. O campo `title` de cada story define o caminho no menu. [preview.tsx](../.storybook/preview.tsx) ordena as seções, importa [os estilos](../packages/ui/styles/index.css) e aplica o tema escolhido na barra de ferramentas. A Web usa o mesmo [módulo de temas](../packages/ui/src/theme.ts).

O [Vite do Storybook](../.storybook/vite.config.ts) carrega React e Tailwind sem ler o `.env` da aplicação. [tsconfig.storybook.json](../tsconfig.storybook.json) verifica os tipos da configuração e das stories.

O [Manserv Helpdesk GenAI](https://github.com/nuage-it/manserv-helpdesk-genai/tree/3577960cf5f2a1894db1f928bea880e4caa63637) inspirou o laboratório e a organização das stories fora de `src`.

## Simular uma falha

Abra [Laboratório → Tarefas → Interativo](http://127.0.0.1:6006/?path=/story/laborat%C3%B3rio-tarefas--interativo).

1. Aumente a latência para 1.500 ms e marque **Falhar na próxima resposta**.
2. Escreva um título e clique em **Adicionar**. Observe o botão ocupado, a mensagem de erro e o texto preservado.
3. Clique novamente em **Adicionar** sem alterar o título. Abra os dois registros `POST /api/tasks` no painel e compare `request.id`.
4. Conclua a tarefa, teste o filtro **Pendentes** e inspecione a resposta. **Reiniciar cenário** recria a sessão com dois projetos e seis tarefas e limpa o histórico.

O [painel](../apps/web/stories/task-lab.tsx) guarda as oito chamadas simuladas mais recentes. A falha é injetada antes de alterar o estado. Para uma resposta perdida após a gravação, teste também o reenvio pela API. O protótipo não representa transações de banco ou concorrência distribuída.

Em [Telas → Projetos](../apps/web/stories/projects.stories.tsx), a story **Reenviar após perder a resposta** simula uma falha depois de salvar. O formulário conserva os IDs do projeto e das tarefas. O teste repete o envio e confere se o projeto e a tarefa aparecem uma única vez.

## Componentes de layout

Abra [Layout → AppShell → Biblioteca](http://127.0.0.1:6006/?path=/story/layout-appshell--biblioteca). Marque uma publicação com a estrela, abra **Favoritos** e busque pelo título. A [versão compacta](http://127.0.0.1:6006/?path=/story/layout-appshell--compacta) mostra o mesmo conteúdo em um painel estreito.

| Componente                                                       | Quando usar                                                     | O que experimentar                                                                         |
| ---------------------------------------------------------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| [AppShell](../packages/ui/src/components/app-shell.tsx)          | Estruturar a página com cabeçalho, navegação e rodapé opcionais | Oculte o menu ou o rodapé em Controls. Abaixo de 48rem, o menu passa para cima do conteúdo |
| [Container](../packages/ui/stories/layout/container.stories.tsx) | Centralizar o conteúdo e limitar a largura                      | Alterne `size` entre `sm`, `md`, `lg` e `full`                                             |
| [Stack](../packages/ui/stories/layout/stack.stories.tsx)         | Organizar campos em coluna ou ações em linha                    | Troque `direction` e ajuste `gap`, `align`, `justify` e `wrap`                             |
| [Grid](../packages/ui/stories/layout/grid.stories.tsx)           | Distribuir itens em colunas conforme a largura disponível       | Aumente `minItemWidth` para reduzir o número de colunas                                    |
| [PageHeader](../packages/ui/src/components/page-header.tsx)      | Mostrar o `h1` da página, uma descrição e uma ação ou indicador | Teste um título longo com um botão em `trailing`                                           |

Importe [os estilos](../packages/ui/styles/index.css) uma vez na entrada da aplicação. Passe os itens como filhos diretos de `Grid`. O `AppShell` já cria o elemento `main` e inclui um atalho de teclado para chegar ao conteúdo.

```tsx
import { AppShell } from '@starter/ui/components/app-shell'
import { Container, Grid, Stack } from '@starter/ui/components/layout'
import { PageHeader } from '@starter/ui/components/page-header'
import type { ReactNode } from 'react'

export function Catalog({ children }: { children: ReactNode }) {
  return (
    <AppShell header={<Container size="lg">Biblioteca</Container>}>
      <Container size="lg" className="py-8">
        <Stack gap="lg">
          <PageHeader title="Publicações" />
          <Grid minItemWidth={256}>{children}</Grid>
        </Stack>
      </Container>
    </AppShell>
  )
}
```

Compare a [story da biblioteca](../packages/ui/stories/layout/app-shell.stories.tsx) com a [tela de tarefas](../apps/web/src/task-screen.tsx). A segunda usa `AppShell` sem menu e exibe o progresso em `PageHeader`.

## A mesma tela com fontes de dados diferentes

[TaskScreen](../apps/web/src/task-screen.tsx) recebe uma porta `TaskClient`. [O aplicativo](../apps/web/src/main.tsx) injeta [httpTasks](../apps/web/src/task-client.ts) no modo integrado ou [prototypeTasks](../apps/web/src/prototype.ts) em modo protótipo. Cada story tem sua própria instância. Os dois adaptadores validam os dados com Zod. O componente não consulta o ambiente para decidir a origem dos dados.

| Comando                | Resultado                                                                                                             |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `yarn dev`             | Cliente HTTP e Fastify com os dados do backend                                                                        |
| `yarn dev:prototype`   | Mesma tela em 5180 com dados de exemplo, sem iniciar a API                                                            |
| `yarn storybook:dev`   | Componentes e telas no mesmo catálogo, sem API                                                                        |
| `yarn lab:build`       | [Laboratório portátil](../apps/web/stories/standalone.tsx) em `apps/web/dist/laboratorio-ui.html` com dados simulados |
| `yarn storybook:build` | Site estático em `storybook-static/` na raiz                                                                          |

A pasta `storybook-static/` contém o HTML, o CSS, o JavaScript e as fontes do catálogo. O Git ignora a pasta. Você pode apagá-la e recriá-la com `yarn storybook:build`. O servidor de desenvolvimento lê as stories diretamente.

Execute `yarn lab:build` depois de `yarn build:web` se precisar dos dois artefatos. O Vite limpa `apps/web/dist` no início do build comum. Hospede somente a saída do build web convencional ao publicar o produto.

## Estilos com Tailwind

O [index.css](../packages/ui/styles/index.css) é a única folha de estilos do projeto. Ele configura o Tailwind, as fontes, os temas, as animações e o foco global. Use classes como `bg-surface`, `text-foreground` e `border-line` no JSX. Elas acompanham o tema ativo.

Para variantes, escreva os nomes completos das classes, como nos [estados do botão](../packages/ui/src/components/button.tsx). Quando o valor só existe em tempo de execução, passe uma variável CSS para uma classe fixa. O [Grid](../packages/ui/src/components/layout.tsx) faz isso com `minItemWidth`.

As variantes `max-narrow`, `max-phone` e `max-tablet` valem até 400, 580 e 930 pixels, respectivamente. Para adaptar um componente à largura do próprio painel, use uma consulta de contêiner como a do [AppShell](../packages/ui/src/components/app-shell.tsx).

## Como acrescentar um componente

1. Decida se a responsabilidade depende do produto. Um campo com erro pertence à UI compartilhada. O formulário que cria uma tarefa pertence à Web.
2. Crie o componente em `packages/ui/src/components`. Use propriedades tipadas, tokens semânticos e nomes acessíveis. O padrão de exportação já aceita `@starter/ui/components/nome`.
3. Crie uma story em `packages/ui/stories/components`. Use estados que façam diferença para a pessoa, como pronto, indisponível, ocupado e erro. Confira o [exemplo do botão](../packages/ui/stories/components/button.stories.tsx).
4. Use o componente na tela e escreva uma story em `apps/web/stories` com um cliente injetado. Veja [a recuperação após falha](../apps/web/stories/tasks.stories.tsx) e [o reenvio com o mesmo ID](../apps/web/stories/task-lab.stories.tsx).
5. Inclua uma função `play` que descreva a ação e o efeito observável. Prefira seletores por papel e nome acessível. Verifique também a navegação por teclado e o layout em tela pequena.

```tsx
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { Button } from '@starter/ui/components/button'

const meta = {
  title: 'Componentes/Ações/Confirmar',
  component: Button,
  args: { children: 'Confirmar', onClick: fn() },
} satisfies Meta<typeof Button>

export default meta

export const Confirmacao: StoryObj<typeof meta> = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Confirmar' }))
    await expect(args.onClick).toHaveBeenCalledOnce()
  },
}
```

## Testar o catálogo

```sh
yarn storybook:typecheck
yarn storybook:test
```

O comando `yarn storybook:test` instala o Chromium headless do Playwright se faltar. O [Vitest](../vitest.config.ts) inicia o próprio servidor em `127.0.0.1` e testa cada story em Claro, Escuro e Dracula. O teste falha se detectar uma violação de acessibilidade. O painel do addon executa o tema Claro para evitar nomes de projeto duplicados.

Para testar só uma parte do catálogo, passe o caminho da pasta ou do arquivo.

```sh
yarn storybook:test packages/ui/stories
yarn storybook:test apps/web/stories
yarn storybook:test packages/ui/stories/components/button.stories.tsx
```

Se aparecer `Executable doesn't exist`, rode `yarn browser:install` novamente. Cada versão do Playwright exige uma revisão específica do Chromium, mesmo quando outra já está instalada. Em Linux, use `yarn browser:install --with-deps` para instalar também as bibliotecas do sistema.

Se várias stories falharem com `Invalid hook call` e o canvas aparecer vazio, compare `yarn why react` e `yarn why react-dom`. A UI, a Web e o `@storybook/addon-docs` precisam compartilhar a mesma instância do React. A configuração do Vite usa `resolve.dedupe` para carregar `react` e `react-dom` da raiz.
