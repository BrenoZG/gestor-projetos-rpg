# Painel de Trabalho e Gestão

Painel administrativo para tocar todo o trabalho num lugar só: projetos de software, conteúdo e serviços para clientes, cada um na sua fase, com prioridade, prazo, cliente e uma tela **Hoje** que mostra o que pede atenção agora.

> **Status:** 2.2 — Fase 2 do Painel v2, com a sincronia do PC ([ADR-0012](docs/adr/0012-painel-de-gestao-sem-gamificacao.md), [ADR-0013](docs/adr/0013-chave-de-sincronia.md)). Até a 1.x este projeto era o "Gestor de Projetos" com progressão estilo RPG; o histórico de versões fica nas [Releases](https://github.com/BrenoZG/gestor-projetos-rpg/releases).

## O que faz

- **Hoje (tela inicial):** até 5 itens fixados como foco do dia, os atrasados, os que vencem em até 3 dias e os projetos sem mudança, no painel ou no PC, há 14 dias ou mais (fuso de São Paulo).
- **Projetos:** de quatro tipos — Software (com parte técnica: arquitetura em Markdown, estilo, capacidades e stacks), Conteúdo, Serviço para cliente e Geral. Cada um tem fase (Ideia → Desenho → Desenvolvimento → Pronto → Em produção, além de Pausado e Encerrado), prioridade (Alta, Média, Baixa), prazo opcional e cliente opcional.
- **Quadro e Lista:** colunas por fase, movidas arrastando (mouse ou dedo) ou pelo botão "Mover"; filtros por texto, stack e prioridade, guardados na URL; indicadores de em andamento, em produção, atrasados e pausados.
- **Tarefas:** registradas em cada Projeto, com status (Backlog → Desenvolvimento → Concluído), prioridade e prazo; a página Tarefas reúne todas, com filtros.
- **Clientes:** nome, empresa, um contato e observações, com o contato mascarado nas listas e os projetos de cada cliente. Sem CPF nem endereço (minimização de dados pessoais).
- **Tags e links:** tags criadas por você (renomeie, junte as repetidas ou exclua as sem uso) e links de referência que abrem numa aba nova; o servidor nunca abre os links.
- **Sincronia com o PC:** por uma chave pessoal gerada em Configurações, o PC envia o estado de cada projeto (`Mapa/`, branch, PRs, CI), as sessões de trabalho e os agentes; as telas Agentes e Sessões e o detalhe do Projeto mostram esses dados, e Hoje avisa quando o último envio passou de 24 h.
- **Exportar:** todos os seus dados num arquivo JSON, em Configurações.

Regras completas em [`docs/requisitos.md`](docs/requisitos.md).

## Stack

| Camada | Tecnologia |
|---|---|
| Aplicação | Next.js 16 (App Router, Server Actions) · React 19 · TypeScript strict |
| Estilo | Tailwind CSS v4 · tokens próprios ([design system](docs/design-system.md)) |
| Dados e auth | Supabase (Postgres 17 + Auth com GitHub OAuth) · RLS em todas as tabelas |
| Validação | Zod |
| Testes | Vitest (unitário) · Playwright + axe (E2E) · pgTAP (banco) |
| Entrega | GitHub Actions · gitleaks · Dependabot · Vercel |

## Arquitetura em resumo

Monolito modular. A UI chama Server Actions, que validam a entrada, aplicam as regras do **domínio puro** (`src/dominio`, sem dependência de framework) e gravam no Postgres com a sessão do usuário. As regras que precisam valer mesmo com dois pedidos ao mesmo tempo — fase ↔ status e o limite de 5 fixados em Hoje — ficam no banco, por trigger. Detalhes e diagramas em [`docs/arquitetura.md`](docs/arquitetura.md).

## Como rodar (Windows)

**Pré-requisitos:** Node.js 24 e Docker Desktop **aberto**.

```powershell
npm ci
npm run db:start            # sobe o Supabase local; na 1ª vez baixa as imagens
Copy-Item .env.example .env.local
# Preencha o .env.local com API_URL e PUBLISHABLE_KEY impressos pelo db:start
# e com o seu ID do GitHub (gh api user --jq .id)
npm run dev                 # http://localhost:3000
```

**Login local com GitHub:**
1. Crie um OAuth App de **desenvolvimento** em GitHub → Settings → Developer settings → OAuth Apps, com Homepage `http://localhost:3000` e callback `http://127.0.0.1:54321/auth/v1/callback`.
2. `Copy-Item supabase/.env.example supabase/.env` e preencha com o Client ID e um Client Secret desse app.
3. `npm run db:stop; npm run db:start` para a CLI ler os valores.

Só a conta cujo ID está em `ALLOWLIST_GITHUB_IDS` entra; as demais veem "Acesso recusado". O login por e-mail fica desligado.

Studio do banco local: http://127.0.0.1:54323. Para liberar memória ao terminar: `npm run db:stop`.

## Scripts

| Script | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run verificar` | Typecheck + lint + formatação + testes + build (o mesmo que o CI) |
| `npm run format` | Formata o código com Prettier |
| `npm run typecheck` | Gera os tipos de rota do Next e roda o `tsc` |
| `npm test` | Testes unitários |
| `npm run test:e2e` | Testes de ponta a ponta (Playwright + axe) contra o build de produção e o Supabase local; rode `npm run build` antes, ou use `npm run test:e2e:completo`, que faz os dois. Usa o Chromium do Playwright: na primeira vez e depois de atualizar o `@playwright/test`, rode `npx playwright install chromium` |
| `npm run db:start` / `db:stop` / `db:reset` | Supabase local |
| `npm run db:test` | Testes do banco em pgTAP (RLS, privilégios e restrições), em `supabase/tests/` |
| `npm run db:advisors` | Advisors de segurança e desempenho do Supabase no banco local; falha em achado `WARN` ou `ERROR` |

## Variáveis de ambiente

| Variável | Obrigatória | Descrição |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | sim | URL da API do Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | sim | Chave pública (`sb_publishable_...`); a proteção dos dados é o RLS |
| `ALLOWLIST_GITHUB_IDS` | sim | IDs numéricos do GitHub autorizados, separados por vírgula |

Contrato validado na inicialização por [`src/lib/ambiente.ts`](src/lib/ambiente.ts). Nunca versione `.env.local`.

As credenciais do OAuth App local (`SUPABASE_AUTH_EXTERNAL_GITHUB_CLIENT_ID` e `_SECRET`) ficam em `supabase/.env`, lido só pela CLI do Supabase (modelo em [`supabase/.env.example`](supabase/.env.example)).

## Deploy

**Produção:** https://gestor-projetos-rpg.vercel.app (o endereço, o repositório e o OAuth App mudam de nome depois do merge da 2.0, por uma lista de verificação; até lá, este é o endereço válido)

Produção só sai pelo workflow **Deploy** (GitHub Actions), a cada merge na `main`: CI → sua aprovação no ambiente `production` → build → migrations → publicação → smoke test em `/api/saude` → rollback automático se o smoke test falhar. App na Vercel (`gru1`), banco no Supabase (`sa-east-1`). Passo a passo, rollback manual e troca de credenciais em [`docs/operacao.md`](docs/operacao.md).

## Documentação

- [Requisitos](docs/requisitos.md) · [Arquitetura](docs/arquitetura.md) · [Operação](docs/operacao.md)
- [Modelo de dados](docs/modelo-de-dados.md) · [Design system](docs/design-system.md)
- [Decisões arquiteturais (ADRs)](docs/adr/) — a mudança para o Painel está no [ADR-0012](docs/adr/0012-painel-de-gestao-sem-gamificacao.md)
- [Gamificação](docs/gamificacao.md) — histórico das regras da 1.x, fora de uso desde a 2.0
- [Política de segurança](SECURITY.md)

## Licença

[MIT](LICENSE)
