# Como contribuir

## Ambiente

1. Node 24 e um MongoDB (Atlas gratuito ou local). Copie `.env.example` para `.env.local` e preencha.
2. `npm install` e `npm run dev`. Para dados de exemplo: `npm run seed`.

O servidor confere as variáveis ao subir (`lib/env.ts`): se faltar algo, a mensagem diz o quê.

## Fluxo

- Branch a partir da `main`, PR de volta para ela. O CI precisa estar verde para o merge.
- Commits em [Conventional Commits](https://www.conventionalcommits.org/pt-br/), em português:
  `feat(board): ...`, `fix(docs): ...`, `test: ...`. O commitlint confere no `git commit`, e o
  release-please usa esses títulos para gerar o `CHANGELOG.md` e a versão.
- O pre-commit (husky + lint-staged) roda ESLint e Prettier nos arquivos alterados.

## Antes de abrir o PR

```bash
npm run typecheck
npm run lint
npm run test:coverage   # Vitest com MongoDB em memória e piso de cobertura
npm run build && npm run test:e2e   # Playwright + axe contra o build de produção
```

## Onde fica cada coisa

A organização está no README (seção "Arquitetura"): Atomic Design no frontend, e no backend
`actions → services → db` (ADR 011). Decisões de arquitetura novas viram um ADR em `docs/adrs`.
