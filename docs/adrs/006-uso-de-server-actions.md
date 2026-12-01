# Uso de Server Actions para mutações

## Data

> 22/11/2026 · atualizada em 01/12/2026

## Status

> Aceita

## Contexto

Necessidade de mutações consistentes em formulários e controle de estado. Com as primeiras actions,
cada uma repetia o mesmo bloco: ler a sessão, validar com zod, checar permissão no workspace,
try/catch e montar o `ActionResult`. Eram cerca de 15 cópias, com pequenas diferenças de mensagem
e de tratamento de erro entre elas.

## Decisão

Todas as mutações são Server Actions criadas com `createAction` (`server/lib/action.ts`):

- `createAction({ name, schema, handler })` lê a sessão, valida a entrada com o schema zod, executa o
  handler e devolve sempre um `ActionResult` (`types.ts`).
- A action é fina: valida, chama um service e revalida o cache. A regra de negócio e o acesso ao
  banco ficam nos services (ADR 011).
- Regras de negócio interrompem o fluxo com `fail("mensagem", fieldErrors?)` (`server/lib/errors.ts`), que vira
  `{ success: false }` para o cliente. Erros inesperados viram uma mensagem genérica e vão para o log
  com o nome da action.
- Permissões usam `requirePermission(workspaceId, userId, permissão)` (`server/services/permission.service.ts`).
- A sessão é lida só em `getSessionUser()`, o que permite trocá-la nos testes.
- Sessões da demonstração pública só podem chamar actions de leitura (`DEMO_ALLOWED`); as demais
  devolvem "demonstração só para leitura" antes de rodar o handler.

Leituras continuam em Server Components chamando os services (ver ADR 005).

## Consequências

- Positivas
  - Cada action descreve só a própria regra; o comportamento padrão é igual em todas.
  - Testável com Vitest sem servidor HTTP (ADR 007).
  - Mensagens de erro consistentes para a pessoa usuária.
- Negativas
  - Mais uma abstração própria para aprender.
  - Uma action que precise de um fluxo muito diferente (ex.: streaming) fica fora do wrapper.
