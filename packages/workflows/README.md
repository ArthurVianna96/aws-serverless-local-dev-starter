# Workflows

Use `@starter/workflows` quando uma operação precisar coordenar serviços de diferentes [funcionalidades](../features/README.md). O workflow decide a ordem das chamadas, quais resultados passam de uma etapa para a próxima e o que fazer se uma delas falhar.

## Uma transação ou uma sequência de eventos?

Em `POST /projects`, o projeto e as tarefas iniciais precisam ser gravados juntos. O [workflow](src/create-project-with-tasks.ts) executa os serviços no mesmo processo e compartilha a transação. Uma falha desfaz as gravações dessa operação.

Uma notificação enviada por outra Lambda depois da criação teria um ciclo de vida próprio. Para esse caso, modele o evento e o consumidor, defina como tratar duplicatas e teste a reentrega no [AWS Emulator](../../docs/aws-local.md). Se for preciso garantir a publicação após o commit, avalie o [padrão outbox](../../docs/arquitetura.md#um-caso-real-de-concorrência). O exemplo atual não publica eventos em `POST /projects`.

## Quando criar um workflow

| Necessidade                                                                 | Onde implementar                                                                                                                              |
| --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Aplicar uma regra de uma única funcionalidade                               | No [domínio](../features/src/tasks/domain/task.ts) ou no [serviço](../features/src/tasks/application/tasks.ts) dessa funcionalidade.          |
| Expor o mesmo caso de uso por HTTP e por evento                             | Na [rota](../../apps/api/src/http/routes/tasks.ts) e no [consumidor](../../apps/workers/src/tasks/consumer.ts). Ambos chamam o mesmo serviço. |
| Usar o resultado de uma funcionalidade em outra e tratar falhas do conjunto | Em um [workflow](src/create-project-with-tasks.ts).                                                                                           |

## Como adicionar um workflow

1. Crie `src/<nome-da-acao>.ts`. O [pacote](package.json) já expõe esse arquivo como `@starter/workflows/<nome-da-acao>`.
2. Exporte uma função que recebe `db: Connection` de `@starter/database` e devolve a função assíncrona que executa a operação. Mantenha no mesmo arquivo os tipos específicos do fluxo.
3. Importe os serviços pelas entradas públicas de `@starter/features/<funcionalidade>`. Cada serviço aplica suas regras e acessa seu repositório. Deixe a tradução de requisições, mensagens e erros nos [apps](../../apps/README.md).
4. Monte o workflow na inicialização do app. A [API](../../apps/api/src/app.ts) usa `scope.create(createProjectWithTasksWorkflow)` e passa a função pronta à [rota](../../apps/api/src/http/routes/projects.ts).

## Falhas e reenvios

Se as gravações precisarem ser confirmadas juntas, abra `db.transaction` dentro da operação. Passe o mesmo `tx` aos serviços e propague os erros para que o banco desfaça as gravações. No [fluxo de criação de projeto](src/create-project-with-tasks.ts), um conflito na segunda tarefa desfaz a primeira e o projeto.

Defina como reconhecer um reenvio e quando sinalizar um conflito. Ao receber um ID já usado, o [serviço de projetos](../features/src/projects/application/projects.ts) confere o nome. O workflow compara os IDs e os títulos das tarefas iniciais na ordem recebida. Tarefas adicionadas depois ficam fora dessa comparação.

Cubra sucesso, falha parcial e reenvio em `tests/<nome-da-acao>.test.ts`. Os [testes do exemplo](tests/create-project-with-tasks.test.ts) também simulam chamadas simultâneas. Com o [PostgreSQL local](../../infra/local/README.md) ativo, rode `yarn test packages/workflows` na raiz.
