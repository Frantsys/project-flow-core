---
name: Project Flow
description: Gestão de projetos para times pequenos, desenhada como a parede de post-its da daily.
colors:
  wall: "#eceef2"
  wall-dot: "#c5cad6"
  ink: "#15172b"
  pen-blue: "#1e2a78"
  rail-hover: "#2b3893"
  rail-border: "#34419c"
  rail-text: "#dfe3ff"
  note-task: "#ffe45c"
  note-bug: "#ff9ebb"
  note-story: "#86d9f2"
  note-done: "#0f5a2b"
  type-task: "#a87a00"
  type-bug: "#d0346a"
  type-story: "#12809f"
  card: "#ffffff"
  muted: "#e1e4eb"
  muted-foreground: "#525870"
  text-secondary: "#3c4159"
  border: "#d2d6df"
  border-strong: "#959bad"
  destructive: "#c8282e"
  destructive-text: "#a8161c"
  dark-wall: "#1c1d20"
  dark-wall-dot: "#34363b"
  dark-card: "#252629"
  dark-foreground: "#eceef5"
  dark-border: "#36373c"
  dark-rail: "#121638"
  dark-rail-hover: "#1f2560"
typography:
  display:
    fontFamily: "Bricolage Grotesque, sans-serif"
    fontSize: "56px"
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Bricolage Grotesque, sans-serif"
    fontSize: "24px"
    fontWeight: 700
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Bricolage Grotesque, sans-serif"
    fontSize: "17px"
    fontWeight: 700
  note-title:
    fontFamily: "Bricolage Grotesque, sans-serif"
    fontSize: "15px"
    fontWeight: 700
    lineHeight: 1.375
  body:
    fontFamily: "Schibsted Grotesk, sans-serif"
    fontSize: "14px"
    fontWeight: 400
  label:
    fontFamily: "Schibsted Grotesk, sans-serif"
    fontSize: "11px"
    fontWeight: 600
    letterSpacing: "0.025em"
  stamp:
    fontFamily: "Bricolage Grotesque, sans-serif"
    fontSize: "11px"
    fontWeight: 800
    lineHeight: "16px"
    letterSpacing: "0.1em"
  code:
    fontFamily: "Geist Mono, monospace"
    fontSize: "11px"
rounded:
  note: "3px"
  sm: "3.6px"
  md: "4.8px"
  lg: "6px"
  xl: "8.4px"
  pill: "9999px"
spacing:
  wall-grid: "16px"
  note-x: "12px"
  note-y: "12px"
  column-gap: "10px"
components:
  note-task:
    backgroundColor: "{colors.note-task}"
    textColor: "{colors.ink}"
    rounded: "{rounded.note}"
    padding: "12px"
  note-bug:
    backgroundColor: "{colors.note-bug}"
    textColor: "{colors.ink}"
    rounded: "{rounded.note}"
    padding: "12px"
  note-story:
    backgroundColor: "{colors.note-story}"
    textColor: "{colors.ink}"
    rounded: "{rounded.note}"
    padding: "12px"
  ink-plate:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.card}"
    rounded: "{rounded.note}"
    padding: "0 6px"
  stamp-done:
    textColor: "{colors.note-done}"
    typography: "{typography.stamp}"
    padding: "0 6px"
  rail:
    backgroundColor: "{colors.pen-blue}"
    textColor: "{colors.rail-text}"
  rail-item-active:
    backgroundColor: "{colors.note-task}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
  rail-item-hover:
    backgroundColor: "{colors.rail-hover}"
    textColor: "{colors.card}"
  button-primary:
    backgroundColor: "{colors.pen-blue}"
    textColor: "{colors.card}"
    rounded: "{rounded.lg}"
  form-card:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xl}"
---

# Design System: Project Flow

## Overview

**Creative North Star: "Parede da retro"**

O app é a parede de post-its do time: fundo de quadro branco com grade de pontos, um trilho lateral azul-caneta e as tarefas como notas chapadas, coloridas pelo tipo. Tudo que é estrutura (colunas, painéis, seções) é marcado a caneta, com um traço sob o título, e não com caixas. O que é estado vira gesto de parede: prioridade em adesivos de votação, concluída ganha carimbo, atraso vira placa de tinta.

As notas são planas: sem papel, dobra, textura ou sombra em repouso. A sombra só aparece quando a nota descola (arrastando, na entrada da página inicial, na nota caída do 404). No escuro, a parede vira lousa grafite e as notas mantêm a cor; a tinta sobre elas não muda.

A densidade é de ferramenta de trabalho diário: notas compactas, texto em quatro tamanhos com hierarquia por peso e caixa, movimento curto. A personalidade mora nos detalhes (inclinação, carimbo, pontos), nunca no caminho de quem está trabalhando.

**Key Characteristics:**

- Grade de pontos da parede no `body` (1 px a cada 16 px); cartões e notas a cobrem.
- Notas chapadas por tipo, texto sempre na tinta.
- Estrutura a caneta: traço de 2 px na cor do texto sob títulos de colunas e painéis.
- Trilho azul-caneta com o item ativo como nota amarela.
- Sombra e inclinação só no gesto de descolar.

## Colors

Uma parede neutra fria, uma tinta quase preta, um azul de caneta e três cores de nota saturadas que carregam o significado do tipo.

### Primary

- **Azul-caneta** (pen-blue): o trilho lateral, o botão principal, o anel de foco e a primeira série dos gráficos no claro. No escuro, o papel de `primary` passa para o amarelo da nota-tarefa.

### Secondary

- **Amarelo da nota-tarefa** (note-task): notas de tarefa, o item ativo do trilho e do cabeçalho, o logo, e o `primary`/anel de foco do tema escuro.
- **Rosa da nota-bug** (note-bug): notas de bug e a nota caída das telas de erro.
- **Ciano da nota-história** (note-story): notas de história.

### Tertiary

- **Verde-carimbo** (note-done): só o carimbo FEITO; fixo nos dois temas porque precisa ler sobre qualquer nota.
- **Tons de tinta do tipo** (type-task, type-bug, type-story): a cor da nota escurecida para gráficos e pequenos indicadores sobre a parede; no escuro clareiam (`#ffd84a`, `#ff8fb0`, `#7ad3ee`).
- **Cor da pessoa**: dez cores fixas (`lib/person-color.ts`, de `#c2410c` a `#0e7490`) tiradas do nome, com texto branco, em avatares e faixas do quadro.

### Neutral

- **Parede** (wall) com **pontos** (wall-dot): fundo de todas as telas.
- **Tinta** (ink): texto principal e todo texto sobre notas.
- **Branco de formulário** (card): só em cartões de formulário, popovers e menus.
- **Cinzas frios** (muted, muted-foreground, text-secondary, border, border-strong): superfícies secundárias, texto de apoio e divisórias.
- **Lousa grafite** (dark-wall, dark-wall-dot, dark-card, dark-border, dark-foreground) e **trilho noturno** (dark-rail, dark-rail-hover): o tema escuro.
- Estados semânticos (`info`, `success`, `warning`, `danger` em pares bg/fg) e `destructive` seguem os tokens de `app/globals.css`.

### Named Rules

**The Ink-On-Notes Rule.** Texto sobre nota é sempre a tinta (`text-note-ink`), nos dois temas. Menus e botões dentro da nota usam a tinta com 10% no hover, nunca as cores da interface.

**The Color-Is-Type Rule.** A cor de uma nota diz o tipo da tarefa (`noteBg` em `lib/labels.ts`) e nada mais. Prioridade, prazo e estado vão em pontos, placas e carimbos, nunca em outra cor de fundo.

**The Rail Remap Rule.** Dentro do trilho (`.rail`) os componentes comuns leem cores remapeadas (texto claro, contornos azuis); não crie variantes próprias para o trilho.

## Typography

**Display Font:** Bricolage Grotesque (500/700/800; aplicada a h1-h3 e títulos de nota)
**Body Font:** Schibsted Grotesk (interface)
**Label/Mono Font:** Geist Mono (códigos de tarefa como `PF-12`)

**Character:** Uma grotesca expressiva e larga para tudo que se lê como escrito na parede, com uma grotesca sóbria para a interface; o mono marca só identificadores.

### Hierarchy

- **Display** (800, 36 px no celular, 56 px a partir de `md`, 1.05): só o título da página inicial.
- **Headline** (700, 24 px): títulos de seção da página inicial e título do projeto (este último em 600).
- **Title** (700, 17 px): títulos de painéis da parede, colunas, nomes de recurso; também o logo.
- **Note title** (700, 15 px, 1.375, até três linhas): título da nota no quadro.
- **Body** (400, 14 px): texto da interface; 18 px com entrelinha folgada na abertura da página inicial.
- **Label** (600, 11 px, caixa alta, 0.025em, opacidade 80%): a linha de código e tipo no topo da nota e rótulos de grupo do trilho.

### Named Rules

**The Weight-Not-Size Rule.** Hierarquia por peso e caixa dentro de poucos tamanhos; não acrescente tamanhos novos para separar níveis.

**The Tabular Rule.** Números em tabelas, pontos e contagens usam algarismos tabulares.

## Layout

A parede é contínua: colunas do quadro com 264 px de largura, 10 px entre notas, rolagem horizontal; colunas recolhidas viram faixas de 44 px com traço superior a caneta. A grade de pontos de 16 px é o ritmo de fundo. Páginas públicas centram em 1120 px com 24 px de margem lateral e seções de 64 px (96 px na abertura em `md`). No celular o trilho sai e o topo assume o azul-caneta; a prévia do quadro na página inicial mostra duas colunas abaixo de `sm`.

## Elevation & Depth

Plano em repouso. Profundidade só existe como gesto de descolar a nota da parede, sempre com a mesma sombra de tinta difusa deslocada para baixo e à direita.

### Shadow Vocabulary

- **Nota descolada** (`box-shadow: 6px 12px 20px rgba(21,23,43,0.24)`): a cópia que segue o cursor ao arrastar e o meio da animação `note-peel`.
- **Nota caída** (`box-shadow: 6px 12px 20px rgba(21,23,43,0.2)`): a nota do 404 e das telas de erro.

### Named Rules

**The Flat-Wall Rule.** Notas, colunas e painéis não têm sombra, borda nem anel. Sombra é sinal de que a nota saiu da parede.

## Shapes

Cantos quase retos: notas e placas com 3 px, controles a partir do raio base de 6 px (`--radius: 0.375rem`). Inclinação é parte do vocabulário: carimbo a -6°, logo e marca do workspace a -6°/-3°, nota arrastada a -2,5°, nota caída a 9°, notas de recurso da página inicial alternando entre -1° e 1°. A única forma que muda além da cor é o bug, que vira bolinha no indicador de tipo.

## Components

### Notas (tarefa)

Cor chapada por tipo, tinta por cima, 3 px de canto, sem borda nem sombra. Topo: alça de arrastar, código em mono e tipo em rótulo, pontos de votação e menu de status. Corpo: título em Bricolage, etiquetas a caneta (contorno de tinta a 30%), pontos de história em placa de tinta a 10%, prazo, sprint e avatar. Hover sobe 2 px; foco desenha um contorno de 3 px no anel com 2 px de afastamento. O link cobre a nota inteira.

### Pontos de votação

Prioridade como adesivos de retro: uma a quatro bolinhas de 8 px (baixa a urgente), sempre na cor da tinta, com o nome da prioridade como rótulo acessível.

### Carimbos

Contorno de 2 px, Bricolage 800 em caixa alta espaçada, inclinado -6°. Tons: FEITO no verde-carimbo, perigo em `destructive-text` (NA LIXEIRA, IRREVERSÍVEL), neutro em `border-strong`. Uma tarefa concluída não some: ganha o carimbo na linha de baixo, sem cobrir o título.

### Placas de tinta

Prazo atrasado (`atrasada · 26 nov`) e prazo de hoje viram placa invertida: fundo tinta, texto branco, 3 px de canto. Legível em qualquer cor de nota, onde vermelho sumiria no rosa. Os demais prazos ficam em texto a 80%.

### Indicador de tipo

Mininota de 12 px na cor do tipo com contorno de tinta a 45%; o bug é redondo.

### Colunas e painéis a caneta

Sem caixa: o título (Bricolage 700, 17 px; 13 px na prévia) fica sobre um traço de 2 px na cor do texto. `WallPanel` aplica isso na visão geral e nos relatórios. Coluna recebendo nota acende com fundo `primary` a 5% e contorno tracejado de 2 px.

### Trilho

Barra lateral azul-caneta. O item ativo é uma nota amarela com texto de tinta (`ActivePill`, que desliza entre itens na troca de tela); hover no azul mais claro do trilho. Rótulos de grupo em label de caixa alta. O cabeçalho global usa o mesmo item ativo amarelo.

### Botões

Primário no `primary` (azul-caneta no claro, amarelo no escuro) com texto de contraste; ghost para ações secundárias. Raio de 6 px (o raio base); hover baixa o fundo para 80%; foco com anel de 3 px a 50%.

### Cartões de formulário

Telas de ajustes, conta e formulários continuam em cartões brancos (`card`, borda `border`, cantos de 8,4 px): é o que se espera de uma tela de configuração.

### Avatares

Iniciais na cor fixa da pessoa com texto branco; sem responsável é um círculo tracejado de tinta a 40%.

### Nota caída

404 e erros: nota de 96 px, amarela (não achei) ou rosa (deu erro), inclinada 9° com a sombra de nota caída.

### Medidor e gráficos

Barras de 10 px em `muted` com preenchimento `chart-1`, canto direito arredondado; séries seguem `chart-1..5` (cores de tinta dos tipos).

### Movimento

- **Troca de tela:** o conteúdo antigo some em 120 ms; o novo aparece em 220 ms e sobe 6 px em 320 ms (`cubic-bezier(0.22, 1, 0.36, 1)`). Trilho e cabeçalhos ficam parados como âncora.
- **Troca de visão do projeto:** desliza 16 px para o lado da aba escolhida.
- **Arrastar:** a cópia sob o cursor inclina -2,5° e ganha a sombra de nota descolada.
- **note-peel:** na página inicial, uma nota descola de "A Fazer", atravessa inclinada e assenta, uma vez só (1,2 s, com 0,8 s de espera).
- **Movimento reduzido:** todas as animações e transições caem para 0,01 ms, view transitions para zero; a nota arrastada não inclina, o hover não sobe, e a `note-peel` só roda com `motion-safe`.

## Do's and Don'ts

### Do:

- **Do** colorir notas só pelo tipo, com `noteBg` e texto `text-note-ink`.
- **Do** marcar colunas, painéis e seções com o título sobre traço de 2 px na cor do texto (`WallPanel` ou `wallCard*`).
- **Do** mostrar prioridade com pontos de votação, conclusão com o carimbo FEITO e prazo atrasado ou de hoje com placa de tinta.
- **Do** reservar sombra e inclinação forte para a nota que descola (arrastar, `note-peel`, nota caída).
- **Do** manter formulários e telas de ajustes em cartões brancos.
- **Do** respeitar `prefers-reduced-motion` em todo gesto novo (`motion-safe:` / `motion-reduce:`).

### Don't:

- **Don't** pôr cartões brancos por trás de conteúdo de leitura (quadro, visão geral, relatórios, listas): o conteúdo fica direto na parede.
- **Don't** montar faixas de números grandes em destaque (hero metrics) no topo das telas.
- **Don't** usar borda lateral colorida como marcador de item ou aba.
- **Don't** usar índigo/violeta como cor de acento da interface; o acento é o azul-caneta no claro e o amarelo no escuro.
- **Don't** dar sombra, borda, dobra ou textura de papel às notas em repouso.
- **Don't** colocar texto em cor de interface sobre uma nota, nem trocar a cor da nota para sinalizar prioridade ou prazo.
