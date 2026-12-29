# Design system

> Identidade herdada do Portfolio do autor (paleta e tipografia), aplicada desde a 2.0 a um painel de gestão sóbrio (ADR-0012, D13). Implementação dos tokens: [`src/app/globals.css`](../src/app/globals.css). Até a 1.x o tema era RPG ("Janelas do Sistema", medalhas metálicas); o histórico está nas versões anteriores deste arquivo no Git.

## 1. Tokens em duas camadas

| Camada | Exemplo | Uso |
|---|---|---|
| Semântico | `--cor-acento-solido: #6b1e35` | Significado e valor. É o que muda se o tema mudar |
| Utilitário | `bg-acento-solido` | O que o componente consome |

Nenhum componente carrega hexadecimal.

### Paleta (tema escuro, único na 2.0)
| Token | Valor | Uso |
|---|---|---|
| `--cor-fundo` | `#0f0e0e` | Fundo da página |
| `--cor-superficie` / `-alta` | `#161514` / `#1e1c1b` | Cartões e painéis · item ativo da navegação |
| `--cor-borda` / `-forte` / `-campo` | `#2b2927` / `#3d3a37` / `#686560` | Separadores · bordas de destaque · borda de campo (3:1, WCAG 1.4.11) |
| `--cor-texto` / `-suave` / `-tenue` | `#f4f4f2` / `#a8a5a0` / `#8a877f` | Texto principal · secundário · terciário (o `-tenue` foi recalibrado para passar AA também sobre `--cor-superficie-alta`) |
| `--cor-acento` | `#c56680` | Texto de destaque, item atual da barra inferior, contorno de foco (4,5:1 sobre o fundo) |
| `--cor-acento-solido` | `#6b1e35` | Área preenchida (botões); o texto por cima é que contrasta |
| `--cor-atencao` | `#967035` | Borda da prioridade Alta (a palavra "Alta" é o sinal; a cor só reforça) |

Tema claro está no backlog.

## 2. Tipografia

| Papel | Fonte | Uso |
|---|---|---|
| Display | Syne 600–800 | Títulos de página e de seção, nomes nos cartões, indicadores numéricos |
| Corpo | DM Sans 400–600 | Texto corrido, navegação e formulários (base 16 px) |
| Mono | JetBrains Mono 400–500 | Rótulos de campo, datas, contagens e stacks |

Arquivos variáveis (subset latin, que cobre o português) dos pacotes `@fontsource-variable/*` (licença OFL), carregados com `next/font/local`: servidos do próprio domínio, com fallback ajustado contra deslocamento de layout. O build não acessa o Google Fonts; a integridade dos arquivos vem do hash no `package-lock.json`.

## 3. Estrutura das telas

- **Casca (`app/(painel)/layout.tsx`):** barra lateral fixa no desktop (≥ 1024 px) com Hoje, Projetos, Tarefas, Clientes, Tags, Configurações e Sair; no celular, barra inferior fixa com 5 destinos (Hoje, Projetos, Tarefas, Clientes e Mais → Configurações, que reúne Tags e Sair). Cada item tem ícone **e** texto.
- **Cabeçalho de página (`componentes/cabecalho-pagina.tsx`):** título, uma linha de contexto e a ação principal; `CLASSES_PAGINA` dá as margens e reserva espaço embaixo para a barra do celular.
- **Moldura de item (`componentes/missoes/janela-missao.tsx`):** link de volta, título e um painel com borda (cadastro, detalhe e edição de projeto e cliente).
- **Ações:** `CLASSES_ACAO_PRINCIPAL` (preenchida, acento sólido) e `CLASSES_ACAO_SECUNDARIA` (contorno), ambas com 48 px de altura.

**Duas restrições técnicas:**
- **CSS Modules não funcionam neste projeto.** A regra do Turbopack para o Tailwind (`'*.css'` em `next.config.ts`) também captura `*.module.css`, e o objeto de classes chega vazio, **sem erro**. Classe reutilizável fica em `@layer components` do `globals.css`.
- **Nada de `style={{…}}`.** A CSP com nonce bloqueia atributos `style` inline.

## 4. Movimento

Só o que ajuda a entender a mudança; nenhum loop decorativo.

| Tipo | O que anima | Duração |
|---|---|---|
| Transição de interface | Cor e fundo de botões, links e itens da navegação | 200 ms |
| Entrada | Painéis e cartões sobem 16 px e aparecem (`.entrada-suave`, com `[animation-delay:…]` em cascata no Quadro) | 520 ms |
| Carregamento | Esqueleto pulsando (`animate-pulse`), com `motion-reduce:animate-none` | contínuo enquanto carrega |

Regras:
1. **Base = estado final:** o CSS sem animação já mostra o conteúdo pronto; a animação só parte de um estado inicial.
2. **Só `transform` e `opacity`** (sem custo de layout).
3. **Menos movimento:** com `prefers-reduced-motion`, a rede de segurança do `globals.css` zera duração **e atraso** de toda animação e transição. O atraso precisa ser zerado à parte: a duração curta não encurta o `animation-delay`, e o cartão ficaria escondido até ele passar.

## 5. Componentes de gestão

| Componente | Onde | Detalhe |
|---|---|---|
| Etiqueta de prioridade | Cartão, Lista, tarefa, Hoje | Texto "Alta/Média/Baixa" com "Prioridade" só para leitor de tela; Alta ganha borda de atenção |
| Etiqueta de prazo | Cartão, Lista, tarefa, Hoje | "Prazo dd/mm/aaaa"; some sem prazo |
| Fase do projeto | Detalhe | `<select>` com as 7 fases, mudança otimista e anúncio ao leitor de tela |
| Fixar em Hoje | Detalhe do projeto, tarefa, Hoje | Botão de alternância (`aria-pressed`) com texto fixo; ligado, a estrela fica preenchida e o texto em negrito. O nome acessível começa pelo texto visível ("Fixar em Hoje: <item>", WCAG 2.5.3). O 6º fixado volta como aviso de erro |
| Indicadores | Projetos | Em andamento, Em produção, Atrasados, Pausados (`<dl>`) |
| Cartão de cliente | Clientes | Nome, empresa, quantos projetos e o contato mascarado |
| Cartão de agente | Agentes | Boneco (`filhote-agente.tsx`, decorativo), nome, objetivo, o que faz; modelo e esforço quando há sincronia. A cauda mexe só com o ponteiro sobre o cartão |

## 6. Acessibilidade

- WCAG 2.2 AA. Contraste calibrado no pior par (texto sobre superfície, não sobre o fundo).
- Foco visível em todo elemento interativo; alvo de toque ≥ 44 × 44 px.
- Página atual na navegação: `aria-current="page"` e mais de um sinal visual (fundo e barra lateral; na barra inferior, cor e peso).
- SVG decorativo com `aria-hidden`; nenhum ícone sem texto ao lado ou rótulo.
- Rolagem horizontal só dentro do Quadro (colunas) e da Lista (tabela); a página nunca rola na horizontal a partir de 360 px.
- Zoom nunca bloqueado.
