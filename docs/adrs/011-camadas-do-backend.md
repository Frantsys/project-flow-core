# Camadas do backend

## Data

> 01/12/2026

## Status

> Aceita

## Contexto

Os services só faziam leitura. As escritas, com as regras de negócio, ficavam dentro das server
actions, que acessavam os models do mongoose direto (`task.actions.ts` tinha 606 linhas). Havia
também um ciclo de imports (`action → lib/auth → rate-limit → action`), blocos de transação e
utilitários repetidos e dois estilos de erro (`fail()` e `ActionResult` devolvido pelo service).

## Decisão

O código de servidor fica em camadas, e cada camada só importa as de baixo:

```
app/ (páginas, route handlers)
  └─ server/actions/    fronteira das mutações: createAction + schema → service → revalidatePath
  └─ server/http/       fronteira da API pública: autenticação por token e respostas HTTP
       └─ server/services/   regras de negócio, leituras e escritas, um arquivo por domínio
            └─ server/lib/        infraestrutura: errors, transaction, rank, dates, ai, rate-limit, totp
            └─ server/db/         models (um por entidade, barrel em models/index.ts) e DTOs (types.ts)
server/schemas/   validação zod por domínio (barrel em index.ts); sem dependência de servidor
lib/              código puro compartilhado com o cliente (labels, permissions, formatters)
```

Regras:

- **Actions** não importam models nem `@/lib/db`. Ficam com 5 a 10 linhas: validam, chamam o service
  e revalidam. `revalidatePath` mora só nelas (e em `server/lib/revalidate.ts`).
- **Services** recebem `userId` e a entrada já validada, conferem a permissão com `requirePermission`
  e interrompem o fluxo com `fail()`. Não importam `next/*`; a exceção é o `after()` do envio de
  e-mail em `notification.service.ts`.
- **`server/lib`** não importa services.
- Toda operação que precisa ser atômica usa `inTransaction` (`server/lib/transaction.ts`).
- Os enums (tipo e prioridade da tarefa) vêm de constantes em `server/db/types.ts`, usadas pelo
  model, pelo zod e pela interface.

## Consequências

- Positivas
  - A regra de negócio fica num lugar só e pode ser reaproveitada (actions, API, scripts).
  - Os testes seguem chamando as actions (ADR 007) e não precisaram mudar.
  - Arquivos menores e sem ciclos de import.
- Negativas
  - Mais arquivos para navegar.
  - `rate-limit.ts` ainda lê o IP com `next/headers` (infraestrutura, não regra de negócio).
