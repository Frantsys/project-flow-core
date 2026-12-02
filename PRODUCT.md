# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Times pequenos de software (de 2 a 15 pessoas: devs, PMs, designers) que organizam o trabalho do dia
a dia num só lugar. Abrem o app várias vezes por dia para ver o que fazer agora, mover tarefas,
planejar a próxima sprint e registrar decisões em documentos. Também é o portfólio/TCC do autor, mas
quem precisa se identificar com o produto e usá-lo bem é o time.

## Product Purpose

Juntar quadro kanban, backlog com sprints, relatórios e documentação do time num fluxo só, para o time
saber o que fazer agora e o que vem depois, sem montar integrações nem planilhas. Sucesso é o time
abrir o Project Flow no começo do dia e não precisar de outra ferramenta para planejar e registrar.

## Positioning

Tarefas, sprints e documentos vivem no mesmo workspace e se referenciam: o documento fica ao lado do
projeto, a tarefa linka direto, a busca (Ctrl K) acha qualquer um. Grátis, sem curva de aprendizado,
feito para times pequenos em vez de empresas grandes.

## Operating Context

- Uso diário em desktop (navegador), com consultas rápidas no celular.
- Rituais: daily (olhar o quadro e "Minhas tarefas"), planejamento de sprint no backlog, revisão nos
  relatórios, escrita de atas e processos nos documentos.
- Interface em português do Brasil; datas e prazos no fuso do Brasil.

## Capabilities and Constraints

- Workspaces com papéis (dono, admin, membro), convites por e-mail, lixeira de 30 dias.
- Projeto com quadro (colunas configuráveis, faixas, arrastar e soltar), lista, backlog com sprints,
  calendário e relatórios; tarefa com subtarefas, comentários com menção, histórico e IA opcional.
- Documentos em Markdown em árvore (workspace ou projeto), anexos e arquivos como documento.
- Notificações, "Minhas tarefas", busca global, atalhos de teclado, demonstração pública só leitura.
- Login por e-mail/senha, Google e GitHub, duas etapas, sessões; API pública v1.
- Stack: Next.js 16 (App Router, Cache Components), React 19, Tailwind 4, componentes shadcn/Radix,
  Atomic Design em `components/`. Hospedagem gratuita na Vercel; só serviços gratuitos.
- Termos de produto: Workspace, Projeto, Quadro, Backlog, Lista, Calendário, Relatórios, Sprint,
  Tarefa, Subtarefa, Documento, Lixeira.

## Brand Commitments

- Nome: Project Flow. O logo atual não é compromisso e pode mudar.
- Modo claro e modo escuro continuam existindo.
- Não pode parecer genérico (o visual padrão shadcn/SaaS: cinza, cartões brancos, botão preto).
- Não pode ficar lento ou pesado: nada de efeitos que deixem o app arrastado.

## Evidence on Hand

- Dados de demonstração do `npm run seed` (workspace Acme Labs, 3 projetos, 40 tarefas) e a
  demonstração pública. Não há depoimentos, clientes, números de uso nem preços: não inventar.

## Product Principles

1. O trabalho de hoje aparece primeiro: o que está comigo, o que atrasou, o que a sprint precisa.
2. Rápido de verdade: navegação instantânea, teclado em tudo, nada que espere animação.
3. Tudo conectado: tarefa, sprint e documento a um clique ou um Ctrl K um do outro.
4. Personalidade sem ruído: identidade própria nos detalhes, sem atrapalhar quem está trabalhando.

## Accessibility & Inclusion

WCAG 2.2 AA (o e2e já roda axe nas telas principais), navegação completa por teclado, respeito a
`prefers-reduced-motion`.
