---
version: 1
slug: "app-w-workspaceslug-projects-projectkey-page-tsx"
primary_target: "app/w/[workspaceSlug]/projects/[projectKey]/page.tsx"
related_targets: ["app/page.tsx","app/globals.css"]
---

# Surface brief: app inteiro (Operate) e página inicial (Persuade)

Escopo: redesenho de todo o frontend. Modo Operate nas telas do app (quadro é a superfície principal);
a página inicial é Persuade, no mesmo mundo. Público: times pequenos de software. Preservar: modo
claro e escuro, todas as funções, termos do produto. Evitar: visual genérico shadcn/SaaS; peso e lentidão.

## Direction contract

THESIS: O quadro volta a ser a parede de post-its do time. Recusa o padrão da categoria: cartões brancos sobre cinza, botão preto, acento índigo.

OWN-WORLD: Fundo de quadro branco (#ECEEF2) com grade de pontos de 8 px; trilho lateral azul-caneta (#1E2A78); notas chapadas por tipo: tarefa amarelo #FFE45C, bug rosa #FF9EBB, história ciano #86D9F2, épico lima #B8EC6E; tinta #15172B. Sem textura, dobra ou sombra de papel. Títulos em Bricolage Grotesque, interface em Schibsted Grotesk; quatro tamanhos de texto, hierarquia por peso e caixa. Cada pessoa com uma cor fixa. No escuro, a parede vira lousa grafite e as notas mantêm a cor.

STORY: O time abre o app e vê a parede: o que está com cada um, o que atrasou, o que a sprint precisa. Move notas, conclui, segue.

FIRST VIEWPORT: Trilho azul à esquerda (workspace, navegação, projetos). Título do projeto em Bricolage 32 px, abas, filtros numa linha. Colunas com título sublinhado a caneta e notas de 118 px de altura mínima; "Nova tarefa" no topo à direita.

FORM: Parede da retro, quinta da lista ordenada. Gesto marcante: ao arrastar, a nota inclina -2,5° e descola com sombra; ao concluir, o carimbo FEITO; prioridade em pontos de votação. seed:f2e54e9f18df46ad

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Decisões em aberto

- Logo novo (a nota amarela inclinada é a proposta inicial).
