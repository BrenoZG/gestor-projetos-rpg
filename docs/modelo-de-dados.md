# Modelo de dados

> **Estado:** migrations versionadas em `supabase/migrations/`. Implementado: `personagem` (M1a), `projetos`, `stacks`, `projeto_stacks`, o trigger de datas (M1b); `estilo_arquitetural`, `capacidades` e a função `salvar_missao_v2` (M1c). A `dificuldade` e a `salvar_missao` do M1b saíram na migration `contrair_dificuldade`; `atualizacoes` (M2); `projetos.tipo`, `tags`, `projeto_tags`, `projeto_links` e a função `salvar_missao_v3` (requisitos 1.4, migration `tipos_tags_links`); a `salvar_missao_v2` e o padrão de `estilo_arquitetural` saíram na migration `contrair_tipos`; a função `renomear_tag` e a exclusão de tag sem uso (requisitos 1.5, migration `renomear_tags`); `eventos_xp`, o trigger de revogação e as funções `salvar_missao_v4`, `criar_atualizacao`, `mudar_status_missao`, `mudar_status_atualizacao` e `resumo_xp` (M3, migration `criar_eventos_xp`). A `salvar_missao_v3` saiu na migration `contrair_salvar_missao_v3`. A função `exportar_dados` (M6, migration `exportar_dados`). **2.0:** `clientes`, as colunas de fase, prioridade, prazo e foco de hoje, os triggers de fase ↔ status e de limite de fixados e a função `salvar_missao_v5` (migration `painel_v2_gestao`, ADR-0012). Desde a 2.0, `personagem`, `eventos_xp` e as funções de XP continuam no banco **sem uso pela interface**, para o rollback à v1; saem na Fase 3.
>
> Modelo **transacional normalizado (3FN)**: o sistema grava e consulta registros individuais; não há camada analítica separada.

## 1. Diagrama entidade-relacionamento

```mermaid
erDiagram
    PERSONAGEM ||--o{ PROJETOS : possui
    PERSONAGEM ||--o{ STACKS : cadastra
    PROJETOS ||--o{ PROJETO_STACKS : usa
    STACKS ||--o{ PROJETO_STACKS : "aparece em"
    PROJETOS ||--o{ ATUALIZACOES : recebe
    PERSONAGEM ||--o{ TAGS : cria
    PROJETOS ||--o{ PROJETO_TAGS : marca
    TAGS ||--o{ PROJETO_TAGS : "aparece em"
    PROJETOS ||--o{ PROJETO_LINKS : guarda
    PERSONAGEM ||--o{ EVENTOS_XP : acumula

    PERSONAGEM {
        uuid user_id PK "= auth.users.id"
        text classe "nulo até a 1ª escolha"
        smallint nivel_maximo
        smallint nivel_visto
        smallint medalha_vista
        timestamptz criado_em
    }
    PROJETOS {
        uuid id PK
        uuid user_id FK
        text tipo "dev ou geral (RN-15)"
        text nome
        text nome_normalizado "único por user_id"
        text descricao
        text arquitetura "Markdown; obrigatória em dev, nula em geral"
        text estilo_arquitetural "base do Rank; nulo em geral"
        text_array capacidades "0 a 8"
        text status
        timestamptz inicio_desenvolvimento_em
        timestamptz concluido_em
        timestamptz criado_em
        timestamptz atualizado_em
    }
    STACKS {
        uuid id PK
        uuid user_id FK
        text nome "grafia exibida"
        text nome_normalizado "único por user_id"
    }
    PROJETO_STACKS {
        uuid projeto_id PK, FK
        uuid stack_id PK, FK
    }
    ATUALIZACOES {
        uuid id PK
        uuid user_id FK
        uuid projeto_id FK "ON DELETE CASCADE"
        text titulo
        text descricao
        text status
        timestamptz concluido_em
        timestamptz criado_em
        timestamptz atualizado_em
    }
    TAGS {
        uuid id PK
        uuid user_id FK
        text nome "grafia exibida"
        text nome_normalizado "único por user_id"
    }
    PROJETO_TAGS {
        uuid projeto_id PK, FK
        uuid tag_id PK, FK
    }
    PROJETO_LINKS {
        uuid id PK
        uuid projeto_id FK "ON DELETE CASCADE"
        text url "https, até 2.000"
        text titulo "opcional"
        smallint ordem "0 a 19, única por projeto"
    }
    EVENTOS_XP {
        uuid id PK
        uuid user_id FK
        text tipo
        text trilha "desenvolvedor ou produtividade"
        uuid referencia_id "id do item; sobrevive à exclusão"
        integer xp "maior que zero"
        text nome_snapshot
        text rank_snapshot
        text_array stacks_snapshot "normalizadas"
        timestamptz criado_em
    }
```

## 2. Dicionário de dados

### Painel v2 (2.0) — o que a migration `painel_v2_gestao` acrescenta

Migration só de **expansão** (ADR-0012): a v1.0.2 continua funcionando sobre o mesmo banco, porque a fase e o status andam juntos por trigger.

#### `clientes` — grão: 1 linha por Cliente
| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `uuid` PK | `gen_random_uuid()` |
| `user_id` | `uuid` FK | dono; `default auth.uid()`; base do RLS |
| `nome` | `text` | 2–120, sem espaços nas pontas |
| `nome_normalizado` | `text` | gerada: `lower(btrim(nome))`; `UNIQUE (user_id, nome_normalizado)` |
| `empresa` | `text` | opcional, 1–120 |
| `contato` | `text` | opcional, 3–254 (e-mail ou telefone). **Dado pessoal** (RN-22): nunca em log; mascarado nas listas |
| `observacoes` | `text` | opcional, até 1.000, não só espaços |
| `criado_em`, `atualizado_em` | `timestamptz` | automáticos (trigger `clientes_registrar_atualizacao`) |

Sem CPF, RG nem endereço (minimização, LGPD). **Privilégios:** `authenticated` lê e apaga os próprios e cria ou altera só `nome`, `empresa`, `contato` e `observacoes`; RLS com uma política por operação. `anon` sem acesso.

#### Colunas novas em `projetos`
| Coluna | Tipo | Regra |
|---|---|---|
| `fase` | `text` | `NOT NULL DEFAULT 'ideia'`; `CHECK` nas 7 fases (RF-30) |
| `fase_alterada_em` | `timestamptz` | gravada pelo trigger a cada mudança de fase |
| `prioridade` | `text` | `alta`, `media` (padrão) ou `baixa` (RF-31) |
| `prazo` | `date` | opcional; dia de calendário, sem hora (RN-23 compara no fuso de São Paulo) |
| `fixado_hoje` | `boolean` | `DEFAULT false` (RF-34) |
| `cliente_id` | `uuid` FK | opcional; `clientes(id) ON DELETE SET NULL` (RN-22) |

`tipo` passa a aceitar `dev`, `conteudo`, `servico` e `geral`; o `CHECK projetos_campos_por_tipo` exige a parte técnica só em `dev`.

#### Colunas novas em `atualizacoes`
`prioridade`, `prazo` e `fixado_hoje`, com as mesmas regras dos projetos.

#### Triggers (os `BEFORE` disparam em ordem alfabética)
- `projetos_a_fase_e_status` → `sincronizar_fase_e_status()` (RN-20): fase → status (Ideia, Desenho, Pausado → `backlog`; Desenvolvimento → `desenvolvimento`; Pronto, Em produção, Encerrado → `concluido`); só o status mudou (v1) → fase Ideia, Desenvolvimento ou Pronto. Grava `fase_alterada_em`. Projeto em fase terminada sai de Hoje (`fixado_hoje := false`). O "a" no nome faz este trigger rodar antes de `projetos_registrar_datas`, que grava as datas do status.
- `projetos_cliente_do_dono` → `conferir_cliente_do_projeto()`: o cliente precisa ser do mesmo dono; senão `P0002`.
- `atualizacoes_desafixar_ao_concluir`: tarefa concluída sai de Hoje.
- `projetos_limite_fixados` e `atualizacoes_limite_fixados` → `conferir_limite_fixados()` (RN-21): com `pg_advisory_xact_lock` por usuário (dois pedidos ao mesmo tempo não passam juntos do limite), conta os fixados nas duas tabelas e recusa o 6º com o SQLSTATE próprio `GF001`.

#### Função `salvar_missao_v5`
Igual à `salvar_missao_v4`, **sem XP** e com `p_fase` (exigida no cadastro, ignorada na edição), `p_prioridade`, `p_prazo` e `p_cliente_id`. Em tipo sem parte técnica, descarta estilo, capacidades e arquitetura. `SECURITY INVOKER`, sob o RLS. Erros: os da v4 e `P0002` para cliente de outro usuário ou inexistente. A `salvar_missao_v4` continua no banco para a v1 até a Fase 3.

#### Grão do que a tela Hoje lê
Um item por projeto **ou** tarefa aberta; a tela junta as duas listas em memória (`montarHoje`), sem JOIN que multiplique linhas. O limite de 5 fixados é uma soma das duas tabelas, nunca uma contagem depois de JOIN.

### `personagem` — grão: 1 linha por usuário
| Coluna | Tipo | Regra |
|---|---|---|
| `user_id` | `uuid` PK | = `auth.users.id`, `ON DELETE CASCADE` |
| `classe` | `text` | `CHECK` nas 8 chaves de `requisitos.md` §6; nulo até a escolha (RF-17) |
| `nivel_maximo` | `smallint` | 1–100; nunca diminui (medalhas permanentes, RN-08) |
| `nivel_visto` | `smallint` | 1–100, padrão 1; último nível cuja cinemática já tocou (M5, RF-16). Só aumenta e não passa do `nivel_maximo`. Na migration, as linhas existentes começaram com o `nivel_maximo` (sem cinemática retroativa) |
| `medalha_vista` | `smallint` | 0–10; última medalha cuja animação já tocou; acompanha o `nivel_visto` (`nivel_visto / 10`) |
| `criado_em` | `timestamptz` | `default now()` |

**Privilégios** (migration `criar_personagem`): `authenticated` lê a linha, cria só com `user_id` (o resto vem dos defaults) e altera só `classe` e `medalha_vista`. `nivel_maximo` fica fora do `UPDATE`: só a função `registrar_nivel_maximo` (M4, `SECURITY DEFINER`, `search_path` vazio, filtro `auth.uid()`) grava esse campo, e grava `greatest(atual, novo)`, então ninguém baixa o próprio nível pela API. Risco aceito, como o `p_xp` (ADR-0003): o dono pode subi-lo chamando a função. `nivel_visto` segue o mesmo desenho (M5): fica fora do `UPDATE` e só a `marcar_conquista_vista(p_nivel)` (`SECURITY DEFINER`, `search_path` vazio, filtro `auth.uid()`) o grava, com `greatest(atual, least(p_nivel, nivel_maximo))`, junto com a `medalha_vista`. Com `UPDATE` na coluna, o usuário também baixaria o valor e a cinemática repetiria. Não há `DELETE`: a linha sai com o usuário (`ON DELETE CASCADE`). `anon` não tem nenhum privilégio.

### `projetos` — grão: 1 linha por Projeto
| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `uuid` PK | `gen_random_uuid()` |
| `user_id` | `uuid` FK | dono; base do RLS |
| `nome` | `text` | 3–80 caracteres |
| `nome_normalizado` | `text` | `lower(trim(nome))`; `UNIQUE (user_id, nome_normalizado)` |
| `tipo` | `text` | `NOT NULL DEFAULT 'dev'`; `CHECK (tipo IN ('dev','conteudo','servico','geral'))` (RN-15, ADR-0010; quatro tipos desde a 2.0) |
| `descricao` | `text` | 1–2.000 |
| `arquitetura` | `text` | nula em `geral`; em `dev`, 1–20.000 e não só espaços (`CHECK`) |
| `estilo_arquitetural` | `text` | nulo em `geral`; `CHECK` nos 7 estilos da RN-14. Sem `DEFAULT`: a Missão `dev` informa o estilo |
| `capacidades` | `text[]` | `NOT NULL DEFAULT '{}'`; `CHECK` de subconjunto das 8 capacidades e no máximo 8 itens. A repetição não é barrada no `CHECK` (sem subconsulta): a função grava sem repetir e o domínio conta capacidades distintas |
| `status` | `text` | `CHECK (status IN ('backlog','desenvolvimento','concluido'))` |
| `inicio_desenvolvimento_em` | `timestamptz` | ingresso mais recente em Desenvolvimento (trava de 24 h) |
| `concluido_em` | `timestamptz` | preenchido só em `concluido` (`CHECK` de coerência) |
| `criado_em`, `atualizado_em` | `timestamptz` | automáticos |
| — | | `CHECK projetos_campos_por_tipo`: `dev` exige estilo e arquitetura; `geral` os exige nulos e `capacidades = '{}'` |

**Datas de status (RN-02):** um trigger `BEFORE INSERT OR UPDATE` grava `inicio_desenvolvimento_em` ao entrar em Desenvolvimento, `concluido_em` ao entrar em Concluído (e o apaga ao sair) e `atualizado_em` em toda edição. Essas colunas ficam fora dos `GRANT`s de escrita: só o trigger as grava.

**Privilégios** (migrations `criar_missoes` e `tipos_tags_links`): `authenticated` lê e apaga as próprias Missões e cria ou altera só `tipo`, `nome`, `descricao`, `arquitetura`, `estilo_arquitetural`, `capacidades` e `status`; `user_id` vem do default `auth.uid()`, nunca do cliente. `anon` não tem nenhum privilégio. Objetos novos no `public` nascem sem acesso (migration `revogar_exposicao_padrao`).

O Rank do Projeto **não é coluna**: o domínio o deriva de `estilo_arquitetural`, `capacidades` e da contagem de stacks (RN-14), e só em `dev`. Guardá-lo criaria duas fontes da verdade.

**Gravação:** `salvar_missao_v4` grava a Missão, as stacks (ou ferramentas), as tags, os links, os vínculos e, na criação, o XP de criação numa transação; na edição, **não altera o status**. A mudança de status (Quadro, RF-20, e ficha) passa pela `mudar_status_missao`, que altera só `status` e grava o XP de conclusão, e não mexe na "última edição" quando o status não muda. As trocas da `salvar_missao` pela v2, da v2 pela v3 e da v3 pela v4 foram feitas em dois deploys cada (expandir e depois contrair, `docs/operacao.md` §4); a v2 saiu na migration `contrair_tipos` e a v3 na `contrair_salvar_missao_v3`.

### `stacks` — grão: 1 linha por stack distinta do usuário
| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `uuid` PK | |
| `user_id` | `uuid` FK | |
| `nome` | `text` | primeira grafia cadastrada (RN-05); 1–40 caracteres |
| `nome_normalizado` | `text` | `UNIQUE (user_id, nome_normalizado)` |

Tabela própria, e não array no projeto: permite autocompletar (evita "Next.js" e "NextJS" coexistirem) e contar uso por stack.

### `projeto_stacks` — grão: 1 linha por par (Projeto, stack)
PK composta `(projeto_id, stack_id)`. Ambas as FKs com `ON DELETE CASCADE`. O RLS só aceita ligar uma Missão do usuário a uma stack do mesmo usuário.

### `tags` — grão: 1 linha por tag distinta do usuário
Espelho de `stacks`: `nome` com 1–30 caracteres (primeira grafia, RN-05, até o dono renomear, RN-19), `nome_normalizado` com `UNIQUE (user_id, nome_normalizado)`. RLS: o dono lê, cria, altera e exclui só a tag **sem uso** (policy com `not exists` em `projeto_tags`: o delete de tag em uso afeta 0 linhas, sem erro). Privilégios (migrations `tipos_tags_links` e `renomear_tags`): `authenticated` insere e altera só `nome` e exclui; `user_id` vem da sessão, nunca do cliente.

### `projeto_tags` — grão: 1 linha por par (Projeto, tag)
PK composta `(projeto_id, tag_id)`, as duas FKs com `ON DELETE CASCADE` e índice por `tag_id` (filtro e cascata). O RLS só aceita ligar uma Missão do usuário a uma tag do mesmo usuário.

### `projeto_links` — grão: 1 linha por link de uma Missão
| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `uuid` PK | |
| `projeto_id` | `uuid` FK | `ON DELETE CASCADE`; o RLS exige a Missão do usuário |
| `url` | `text` | até 2.000; `CHECK` de `https://` sem usuário ou senha antes do domínio (segunda barreira da RN-17) |
| `titulo` | `text` | opcional; até 80 e não só espaços |
| `ordem` | `smallint` | 0–19, posição na tela; `UNIQUE (projeto_id, ordem)` |

Os links não são alterados, só trocados inteiros pela função de gravação. O servidor nunca busca o endereço (sem risco de SSRF).

### Função `salvar_missao_v4`
Cria (`p_id` nulo) ou altera uma Missão com tipo, stacks ou ferramentas, tags e links, **numa transação** (ADR-0003). Em `geral`, descarta estilo, capacidades e arquitetura (RN-16). Insere stacks e tags novas (`on conflict do nothing`, mantendo a primeira grafia), substitui os vínculos e regrava os links com `ordem` 0, 1, …. Na edição, ignora `p_status`; no cadastro, o exige. Na criação, grava em `eventos_xp` o XP de `p_xp_criacao`, calculado pelo domínio (RN-06), na trilha do tipo; com `p_xp_criacao` nulo, não grava evento. `SECURITY INVOKER`: roda com a sessão de quem chama, sob o RLS. Erros: `23505` nome repetido · `23514` campo fora da regra · `22023` arquitetura vazia, status inicial ausente ou quantidade fora do limite (stacks 1–20 em `dev` e 0–20 em `geral`, tags 0–10, links 0–20) · `P0002` Missão inexistente ou de outro usuário.

### Função `renomear_tag`
Renomeia uma tag do usuário (`p_id`) para `p_nome` (sem espaços nas pontas). Se o nome novo já é de outra tag do usuário (comparação da RN-05), devolve o conflito sem mudar nada; com `p_juntar`, **numa transação**, passa os vínculos para a tag existente (`on conflict do nothing` descarta o vínculo repetido), dá a ela a grafia digitada e exclui a tag renomeada (RN-19). Devolve uma linha `(resultado, projetos, destino)`: `resultado` é `renomeada`, `conflito` ou `juntada`; `projetos`, quantas Missões tinham a tag; `destino`, a grafia final (no conflito, a da tag existente). Trava as duas tags com `for update`. `SECURITY INVOKER`, sob o RLS. Erros: `P0002` tag inexistente ou de outro usuário · `23514` nome fora da regra (CHECK da tabela).

### Função `exportar_dados`
Devolve todos os dados do usuário logado num único `jsonb` (RF-14): `personagem` (objeto ou nulo; o app aceita a falta dele e de `eventos_xp` desde a 2.2.2, para a Fase 3 poder apagá-los) e uma lista por tabela (`clientes` desde a 2.0, `projetos`, `stacks`, `projeto_stacks`, `tags`, `projeto_tags`, `projeto_links`, `atualizacoes`, `eventos_xp`), em ordem de criação. Cada linha sai inteira, menos `user_id` e `nome_normalizado` (gerada). Um valor só, e não uma consulta por tabela, porque a Data API corta cada consulta em `max_rows` (1.000), e porque um único comando lê uma foto consistente. `SECURITY INVOKER`, `search_path` vazio, executável só por `authenticated`; o filtro por `auth.uid()` repete o RLS. O pgTAP (`exportar_dados.test.sql`) prende as chaves de cada tabela: coluna nova muda o formato do arquivo (`versao_formato`) e precisa de decisão. **2.0:** `versao_formato` 2 (`clientes` e as colunas novas; ADR-0012); o `formato` continua `gestor-projetos-rpg/export`, porque é contrato de dados, não marca. **2.1:** `versao_formato` 3 (`sinc_projetos`, `sinc_sessoes`, `sinc_agentes`, `sinc_registros`; ADR-0013). A chave de sincronia e os envios nunca saem.

### `atualizacoes` — grão: 1 linha por Atualização
| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `uuid` PK | `gen_random_uuid()` |
| `user_id` | `uuid` FK | dono; base do RLS |
| `projeto_id` | `uuid` FK | obrigatório; `ON DELETE CASCADE` (RN-04) |
| `titulo` | `text` | 3–120, sem espaços nas pontas |
| `descricao` | `text` | até 5.000, não só espaços |
| `status` | `text` | `CHECK` nos 3 status; padrão `backlog` |
| `concluido_em` | `timestamptz` | preenchido só em `concluido` (`CHECK` de coerência) |
| `criado_em`, `atualizado_em` | `timestamptz` | automáticos; o histórico (RF-09) ordena por `criado_em` |

**Datas:** o trigger `registrar_datas_da_atualizacao` grava `concluido_em` ao entrar em Concluído (e o apaga ao sair) e `atualizado_em` em toda edição. Não há data de ingresso em Desenvolvimento: a trava de 24 h é só do Projeto.

**Privilégios e RLS** (migration `criar_atualizacoes`): `authenticated` lê e apaga as próprias e cria ou altera só `projeto_id`, `titulo`, `descricao` e `status`. As políticas de `INSERT` e `UPDATE` também exigem que a Missão de `projeto_id` seja do usuário (RN-01): sem isso, alguém penduraria uma Atualização na Missão de outro. Índices: `(projeto_id, criado_em desc)` para o histórico e `(user_id, status, criado_em desc)` para a página geral.

### `eventos_xp` — grão: 1 linha por evento de XP de um item
| Coluna | Tipo | Regra |
|---|---|---|
| `tipo` | `text` | `criacao_projeto` · `criacao_atualizacao` · `conclusao_projeto` · `conclusao_atualizacao` |
| `trilha` | `text` | `desenvolvedor` · `produtividade`, pelo tipo do Projeto no momento do evento; trocar o tipo depois não move o XP (RN-16, RN-18) |
| `referencia_id` | `uuid` | id do Projeto ou Atualização. **Sem FK**: o evento precisa sobreviver à exclusão do item |
| `xp` | `integer` | `CHECK (xp > 0)` |
| `nome_snapshot` | `text` | nome do item no momento do evento (Registro de Projetos) |
| `rank_snapshot` | `text` | Rank do Projeto na conclusão; nulo na trilha Produtividade e na criação |
| `stacks_snapshot` | `text[]` | stacks ou ferramentas normalizadas, só na conclusão do Projeto (base da Maestria e do Domínio, função `maestria()`) |
| — | | `UNIQUE (user_id, referencia_id, tipo)`: garante RN-06a no banco; o dono na chave impede que um usuário ocupe o par de outro |

**Append-only** (ADR-0011): o RLS deixa o dono ler; inserir só para item próprio; apagar só o evento de criação de item já excluído. Não há `UPDATE`. As funções gravam o item e o evento numa transação, com o XP calculado no domínio (ADR-0003). A única remoção é a revogação do XP de criação (RN-06c), feita pelo trigger `revogar_xp_de_criacao` (`AFTER DELETE` em `projetos` e `atualizacoes`), que vale também na cascata. Índice `(user_id, trilha) include (xp)` para a soma do HUD.

### Sincronia (2.1) — fotografias enviadas pelo PC (ADR-0013, RF-35..40)
| Tabela | Grão | Chave | Como muda |
|---|---|---|---|
| `chaves_sincronia` | 1 linha por chave gerada | `id`; `hash` único; 1 ativa por usuário (índice parcial) | `registrar_chave_sincronia` revoga a anterior e grava o hash; `revogar_chave_sincronia`. Ninguém lê `hash` |
| `sinc_envios` | 1 linha por envio com chave válida | `id` | Base do limite de 30/h; linhas com mais de 1 dia são apagadas a cada envio. Interna: sem acesso pela Data API |
| `sinc_projetos` | 1 linha por pasta de projeto do PC | `(user_id, pasta)` | Fotografia: o lote com `projetos` substitui o conjunto. `projeto_id` liga ao projeto do dono (`on delete set null`) |
| `sinc_sessoes` | 1 linha por sessão do Claude Code | `(user_id, sessao)` | Upsert; nunca apagada pela sincronia. Sem texto de mensagem |
| `sinc_agentes` | 1 linha por agente | `(user_id, nome)` | Fotografia, como `sinc_projetos` |
| `sinc_registros` | 1 linha de `decisoes.md` ou `historico.md` | `(user_id, hash)`; hash = SHA-256 de pasta, tipo e texto, calculado no banco | Só insere (`on conflict do nothing`); nunca apagada pela sincronia. `ordem` (identidade) guarda a chegada, na ordem do lote, e desempata as linhas do mesmo dia; tem buracos |

**Função `receber_sincronia(p_chave, p_lote)`:** `SECURITY DEFINER`, `search_path` vazio, executável só por `anon`. A ordem é: confere o formato da chave e o hash ativo, trava por chave, conta o limite (o envio conta mesmo se o lote for recusado), confere tamanho (≤ 256 KB) e forma, e grava num bloco próprio. Um erro de tipo ou de `CHECK` vira `lote-invalido` sem gravar nada. Uma parte ausente do lote não muda. Uma pasta sem projeto cria um projeto Geral em Desenvolvimento; os campos do dono nunca são alterados (D11). Leitura das tabelas `sinc_*`: só o dono, por RLS e `GRANT SELECT`.

## 3. Segurança no banco

- RLS habilitado em **todas** as tabelas, com política `user_id = auth.uid()` para cada operação permitida.
- A aplicação usa a sessão do usuário (publishable key + JWT), nunca a `service_role`.
- Privilégios explícitos e por coluna (`GRANT`), porque a Data API não expõe tabelas novas automaticamente e o RLS filtra linhas, não colunas.
- Testes de banco em pgTAP (`supabase/tests/database/`, `npm run db:test`) provam que um usuário B não lê nem altera dados de um usuário A. Rodam no CI (job `banco`) a cada PR, junto com os advisors.

## 4. Consultas derivadas e grão

| Consulta | Fonte | Atenção ao grão |
|---|---|---|
| XP total por trilha | `resumo_xp()`: `SUM(xp)` em `eventos_xp` do usuário, por `trilha` | Grão do evento: sem JOIN, sem risco de duplicação |
| Nível, título, Rank do Aventureiro | XP total + domínio | Calculado, não armazenado (exceto `nivel_maximo`) |
| Maestria e Domínio | `maestria()` (M5, `SECURITY INVOKER`, sob o RLS): `unnest` distinto de `stacks_snapshot` em eventos `conclusao_projeto`, agrupado por trilha e stack; nome exibido pelo `LEFT JOIN` com `stacks` (1:1 por `user_id` + `nome_normalizado`), ou a grafia do snapshot | Grão: trilha + stack. O XP de um Projeto é replicado para cada stack **por definição** (ver `gamificacao.md` §5). A soma entre stacks não é o XP total. O `distinct` impede que uma stack repetida no mesmo snapshot conte duas vezes |
| Registro de Projetos | `eventos_xp` ordenado por `criado_em` | Usa os snapshots; continua legível após exclusões |
| Export JSON (RF-14) | `exportar_dados()`: um `jsonb_agg` por tabela, sem JOIN entre elas | Grão de cada tabela preservado (1 linha = 1 item da lista); vínculos de stack, tag e link filtrados pelos Projetos do usuário |

## 5. Qualidade de dados (restrições no banco)

| Dimensão | Garantia |
|---|---|
| Validade | `CHECK` em status, estilo arquitetural, capacidades, classe, tamanhos e `xp > 0` |
| Unicidade | `UNIQUE` em nome normalizado de Projeto e stack; `UNIQUE (user_id, referencia_id, tipo)` no ledger |
| Completude | `NOT NULL` em todo campo obrigatório |
| Consistência | `CHECK` de coerência entre `status` e `concluido_em`; função atômica para status + XP |
