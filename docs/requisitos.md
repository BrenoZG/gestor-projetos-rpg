# Especificação de Requisitos — Painel de Trabalho e Gestão

> Versão 2.3 · Fase 3 da v2 (ADR-0012, ADR-0013, ADR-0014). Mudanças de requisito atualizam este documento **e** a matriz de rastreabilidade no fim.
>
> **2.3.1 (2027-01-01, limites no banco):** o banco também recusa mais de 10 tags (RF-24) ou 20 stacks (RN-15) por projeto e prazo fora de 2000 a 2100 (RF-31). Antes, só o app conferia. Nada muda na tela.
>
> **2.3 (2026-12-31, Painel v2 — Fase 3, Limpeza):** as tabelas e funções do jogo saem do banco (ADR-0014). O export (RF-14) deixa de trazer personagem e XP (`versao_formato` 5).
>
> **2.2.1 (2026-12-31, correções da auditoria):** a lista de parados passa a contar o `Mapa/` atualizado no PC, que a sincronia já envia (RN-23), e as linhas do mesmo dia no detalhe do Projeto seguem a ordem do arquivo, a mais nova primeiro (RF-40).
>
> **2.2 (2026-12-28, equipe de agentes):** a tela Agentes ganha um boneco por agente, com objetivo e o que faz, e deixa de depender da sincronia para mostrar a equipe (RF-41). Origem: pedido do dono de 2026-12-28.
>
> **2.1 (2026-12-04, Painel v2 — Fase 2, Sincronia):** o PC envia ao Painel, por uma chave pessoal (ADR-0013), o estado de cada projeto, as sessões do Claude Code, os agentes e as linhas de decisões e histórico (RF-35 a RF-40). RNF-01 ganha a exceção da rota `/api/sincronizar`, que autentica pela chave. Os RF-24 a RF-28 da proposta de sincronia viraram RF-35 a RF-39 (os números já eram de tags e tipos); RF-40 é a ampliação C9 do centro. Origem: mandato da Fase 2 (2026-12-01) e respostas do dono de 2026-12-04.
>
> **2.0 (2026-12-03, Painel v2 — Fase 1):** o Gestor de Projetos vira **Painel de Trabalho e Gestão** (ADR-0012). A interface deixa de ter jogo: **saem** XP, níveis, medalhas, Rank do Projeto e do Aventureiro, Classes, Maestria e Domínio, a Ficha, o atalho `C`, a cinemática e a Janela do Sistema (RF-12, RF-15 a RF-19, RN-06 a RN-14 e RN-18 ficam **retirados**; as tabelas continuam no banco até a Fase 3, sem uso pela interface). **Entram** as fases do projeto (RF-30, RN-20), prioridade e prazo em projetos e tarefas (RF-31), quatro tipos (RF-23 revisto), clientes (RF-32, RN-22) e a tela Hoje como início (RF-33, RF-34, RN-21, RN-23). Na interface, Missão é **Projeto** e Atualização é **Tarefa**; no código e no banco os nomes não mudam. O Quadro (RF-20) e a Lista (RF-22) passam a ser por fase, e o filtro por Rank (RF-21) vira filtro por prioridade. RNF-03: a rolagem horizontal é permitida só dentro do Quadro e da Lista (conteúdo em duas dimensões); a página nunca rola na horizontal. RNF-02 sobe para WCAG 2.2 AA. Origem: proposta do Painel v2 aprovada pelo dono em 2026-12-01.
>
> **1.10 (2026-10-31, M6):** o export (RF-14) fica na seção Backup da Ficha e baixa `gestor-projetos-AAAA-MM-DD.json` (data de São Paulo) com as linhas do usuário de todas as tabelas, cada uma numa lista com os ids preservados, dentro de um envelope com a versão do formato. O arquivo não traz o e-mail nem o login do GitHub (minimização, LGPD), as colunas que o banco recalcula, os valores derivados (nível, Rank, totais) nem as preferências guardadas no navegador. Importar o arquivo de volta fica fora da v1. Critérios de aceite na §8. Origem: proposta do M6 aprovada pelo dono.
>
> **1.9 (2026-10-31, M5):** a página do Personagem vira a Ficha (RF-19; a rota continua `/personagem` e o menu diz "Ficha"), com a Maestria por stack e o Domínio por ferramenta (RN-10, RN-18). `C` abre a Ficha e `Esc` volta para a tela anterior, ou para o Quadro quando a Ficha foi a primeira tela; o atalho `C` é ignorado em campo de texto, com Ctrl/Alt/⌘, com tecla segurada e com uma janela aberta, e é desligado por aparelho (RN-12). O `Esc` não depende desse liga/desliga, porque não é tecla de caractere. A cinemática (RF-16) é só da trilha Desenvolvedor: vários níveis de uma vez viram uma cinemática só, com a medalha mais alta, e os níveis alcançados antes do M5 não tocam. A Janela do Sistema mostra o resultado da conclusão de **Projeto** e vem antes da cinemática; a conclusão de Atualização continua com o aviso do M3. Origem: proposta do M5 aprovada pelo dono.
>
> **1.8 (2026-10-31, M4):** a troca de Classe (RF-18) e as medalhas (RF-15) ficam na página do Personagem, semente da Ficha (RF-19, M5); medalha conquistada = maior nível já alcançado, guardado em `nivel_maximo` já no M4, para a revogação de XP não tirar medalha (RN-08). A animação da RN-08 continua no M5. Origem: proposta do M4 aprovada pelo dono.
>
> **1.7 (2026-10-31, M3):** o HUD mostra também a trilha Produtividade (nível e progresso), só quando ela tem XP (RF-12, RN-18); a revogação do XP de criação vale para as Atualizações excluídas junto com o Projeto (RN-06c); ao concluir, a interface informa o XP ganho ou por que não houve XP; a Maestria e o Domínio são calculados e exibidos no M5, e o M3 grava o snapshot das stacks e ferramentas na conclusão (RN-10). Origem: proposta do M3 aprovada pelo dono.
>
> **1.6 (2026-10-31, antes do M3):** vocabulário da interface — "Missão" passa a ser "Projeto" e "Rank do Caçador" passa a ser "Rank do Aventureiro" (o Rank de Missão vira Rank do Projeto). Só nomes mudam: nenhuma regra, RF ou RN muda de sentido. No código e no banco o nome continua "Missão" (glossário). Origem: pedido do dono.
>
> **1.5 (2026-10-30, antes do M3):** página Tags com a quantidade de Projetos de cada tag (RF-27), renomear tag (RF-28) e excluir tag sem uso (RF-29); renomear para um nome que já existe junta as tags, depois de confirmação (RN-19). Sai do fora de escopo "renomear ou excluir tags"; entra "excluir tag em uso". Origem: pedido do dono, para corrigir tags digitadas errado.
>
> **1.4 (2026-10-29, antes do M3):** o Projeto ganha tipo — Desenvolvimento (tudo como antes) ou Geral (sem parte técnica e sem Rank, com ferramentas opcionais) (RF-23, RN-15, RN-16, ADR-0010); tags criadas pelo usuário (RF-24); links de referência (RF-26, RN-17); filtros por tipo e por tag (RF-25); a edição deixa de mudar o status, que muda pelo Quadro e pela ficha (RF-03); a trilha de XP Produtividade para os projetos Gerais fica especificada para o M3 (RN-18). Origem: pedido do dono, para gerir ideias fora da programação (revenda, vídeos, marketing, serviços).
>
> **1.3 (M2, 2026-10-28):** as Atualizações ficam na ficha da Missão, depois dos dados e antes de editar e excluir (RF-09, com o histórico pela data de criação); a página geral de Atualizações só consulta e muda status (RF-10); o RF-11 e a parte "Projetos por status" do RF-10 ficam atendidos pelo Quadro do M1c.
>
> **1.2 (M1c, 2026-10-27):** a dificuldade declarada sai; o Rank de Missão passa a ser calculado pelo estilo arquitetural, pelas capacidades e pelas stacks (RN-14); a estrutura/arquitetura vira obrigatória; mover Missões arrastando ou pelo botão (RF-20), filtros (RF-21) e visão Lista (RF-22) entram no escopo, e o "Kanban com arrastar" sai do fora de escopo. Origem: teste do dono em produção, em 26/10.
>
> **1.1 (M1b, 2026-10-26):** nome de stack limitado a 40 caracteres; rótulos das dificuldades intermediárias; RN-02 (status) e o keepalive (RNF-07) antecipados para o M1b.

## 1. Objetivo

Registrar todo projeto pessoal e toda atualização de projeto num lugar só, para que nenhuma ideia fique apenas "na cabeça". A progressão estilo RPG (XP, níveis, medalhas, Ranks) existe para **motivar a conclusão**, não para substituir o registro.

- **Usuário:** um único (o dono do sistema). Não há multiusuário na v1.
- **Medida de sucesso:** o sistema ser a fonte única dos projetos do dono. Não é medível automaticamente; o sinal prático é o uso contínuo.

## 2. Glossário

| Termo | Significado |
|---|---|
| **Projeto** | O que o dono cadastra e acompanha no Quadro, de dois tipos (abaixo). É o nome usado na interface. No código e no banco continua **Missão** (`salvar_missao_v5`; a tabela é `projetos`). |
| **Tipo de Projeto** | **Desenvolvimento**: o resultado principal é código que o dono escreve e mantém (site, SaaS, app, automação, pipeline). **Geral**: o resultado principal é outra coisa (venda, conteúdo, serviço, aprendizado); código, se houver, é ferramenta de apoio. |
| **Ferramenta** | O que um Projeto Geral usa para ser feito (ex.: Canva, CapCut). Mesmo cadastro das stacks; muda o rótulo. |
| **Tag** | Etiqueta livre, criada pelo dono, para organizar e filtrar Projetos de qualquer tipo (ex.: Revenda, IA). Não muda regra nenhuma. |
| **Link de referência** | Endereço `https` guardado no Projeto como lembrete (Google Drive, página, vídeo do YouTube ou do Instagram). O sistema nunca o abre. |
| **Atualização** | Melhoria, correção ou implementação nova dentro de um Projeto existente. Sempre vinculada a um Projeto. |
| **Ideia** | Não é entidade: uma ideia é um Projeto (ou Atualização) em status `Backlog`. |
| **Estilo arquitetural** | Como o Projeto se organiza: Script ou automação, Monolito, Monolito modular, Hexagonal / Clean, Serverless, Orientado a eventos ou Microsserviços. |
| **Capacidade** | O que o Projeto entrega além do código de negócio: Autenticação, Banco de dados, Integração com API externa, Tempo real, Filas e processamento assíncrono, IA ou machine learning, CI/CD e deploy, App mobile. |
| **Rank do Projeto** | Letra E–S calculada pelo sistema a partir do estilo arquitetural, das capacidades e da quantidade de stacks do Projeto (RN-14). É a dificuldade do Projeto. |
| **Rank do Aventureiro** | Letra E–S do personagem, derivada do nível. Independe do Rank do Projeto. |
| **XP** | Pontos de experiência. Concedidos por eventos registrados no ledger. |
| **Ledger de XP** | Registro permanente e append-only de cada ganho de XP. |
| **Medalha / Título** | Conquista a cada 10 níveis; cada medalha traz um título novo. |
| **Maestria** | Nível por stack, derivado do XP dos projetos concluídos que usam a stack. |
| **Classe** | Identidade do personagem (ex.: Arquimago de Dados). Puramente visual. |

## 3. Entidades e campos

### Projeto
| Campo | Regra |
|---|---|
| Nome | Obrigatório, 3–80 caracteres, **único por usuário** sem diferenciar maiúscula/minúscula e ignorando espaços nas pontas. |
| Tipo | Obrigatório: `Desenvolvimento` ou `Geral` (RN-15). Projetos anteriores à 1.4 são `Desenvolvimento`. |
| Descrição | Obrigatória, 1–2.000 caracteres. |
| Estrutura / arquitetura | Só em Desenvolvimento: obrigatória, Markdown, 1–20.000 caracteres (só espaços não vale). |
| Estilo arquitetural | Só em Desenvolvimento: obrigatório, um da lista do glossário. |
| Capacidades | Só em Desenvolvimento: 0 a 8, da lista do glossário, sem repetição. |
| Stacks / ferramentas | Desenvolvimento: 1 a 20 stacks. Geral: 0 a 20 ferramentas. Cada nome com 1 a 40 caracteres; na digitação, a vírgula separa os nomes. |
| Tags | 0 a 10, cada uma com 1 a 30 caracteres, sem repetição (mesma regra da RN-05). |
| Links de referência | 0 a 20, conforme RN-17, cada um com título opcional de até 80 caracteres. |
| Status | `Backlog` · `Desenvolvimento` · `Concluído`. Padrão: `Backlog`. Escolhido no cadastro; depois, muda pelo Quadro e pela ficha. |
| Datas (automáticas) | Criação · última edição · ingresso mais recente em `Desenvolvimento` · conclusão. |

### Atualização
| Campo | Regra |
|---|---|
| Projeto | Obrigatório. |
| Título | Obrigatório, 3–120 caracteres. |
| Descrição | Obrigatória, 1–5.000 caracteres, Markdown. Descreve o que foi feito. |
| Status | `Backlog` · `Desenvolvimento` · `Concluído`. Padrão: `Backlog`. |
| Datas (automáticas) | Criação · última edição · conclusão. |

### Personagem
| Campo | Regra |
|---|---|
| Classe | Uma das 8 classes da seção 6. Vazia até a primeira escolha. |
| Nível máximo alcançado | Mantido pelo sistema; garante medalhas permanentes. |
| Último nível e última medalha vistos | Mantidos pelo sistema; garantem que a animação de conquista toque uma única vez. |

## 4. Requisitos funcionais

| ID | Requisito | Prioridade |
|---|---|---|
| RF-01 | O sistema deve permitir ao usuário autenticado cadastrar um Projeto. | Must |
| RF-02 | O sistema deve listar os Projetos do usuário. | Must |
| RF-03 | O sistema deve permitir editar um Projeto, inclusive o tipo (RN-16). A edição não muda o status, que muda pelo Quadro (RF-20) e pela ficha. | Must |
| RF-04 | O sistema deve permitir excluir um Projeto, conforme RN-04. | Must |
| RF-05 | O sistema deve permitir cadastrar uma Atualização vinculada a um Projeto. | Must |
| RF-06 | O sistema deve listar as Atualizações de um Projeto. | Must |
| RF-07 | O sistema deve permitir editar uma Atualização, inclusive o Projeto vinculado. | Must |
| RF-08 | O sistema deve permitir excluir uma Atualização. | Must |
| RF-09 | O sistema deve exibir, no fim da página do Projeto (antes de editar e excluir), o histórico das Atualizações em ordem decrescente de **data de criação**, com registro, edição, exclusão e mudança de status ali mesmo. | Must |
| RF-10 | O sistema deve filtrar Projetos e Atualizações por status, e Atualizações também por Projeto. | Should |
| RF-11 | O sistema deve buscar Projetos por trecho do nome e por stack. | Should |
| RF-12 | O sistema deve exibir XP total, nível, título, Rank do Aventureiro e progresso até o próximo nível e, quando a trilha Produtividade tiver XP, o nível e o progresso dela (RN-18). | Must |
| RF-13 | O sistema deve permitir acesso apenas a contas GitHub presentes na allowlist. | Must |
| RF-14 | O sistema deve exportar todos os dados do usuário em um arquivo JSON, sem dados de identificação da conta GitHub (critérios na §8). | Must |
| RF-15 | O sistema deve exibir as medalhas conquistadas e bloqueadas. | Must |
| RF-16 | O sistema deve exibir a animação de conquista ao subir de nível e ao ganhar medalha, conforme RN-08. | Should |
| RF-17 | O sistema deve exigir a escolha de uma Classe no primeiro acesso, antes de exibir o Quadro de Projetos. | Must |
| RF-18 | O sistema deve permitir trocar de Classe a qualquer momento pela Ficha do Personagem (RF-19). | Should |
| RF-19 | O sistema deve exibir a Ficha do Personagem, acessível pelo menu e pela tecla `C`, conforme RN-12. | Must |
| RF-20 | O sistema deve permitir mover um Projeto entre as colunas do Quadro sem abrir a edição: arrastando o cartão (mouse ou toque) ou pelo botão "Mover", que funciona só com o teclado (WCAG 2.5.7), conforme RN-02. | Must |
| RF-21 | O sistema deve filtrar os Projetos do Quadro por texto (no nome e na descrição, sem diferenciar maiúsculas nem acentos), por stack e por Rank do Projeto, com todos os filtros combinados; os filtros ficam na URL. | Should |
| RF-22 | O sistema deve oferecer a visão Lista: uma tabela com todos os Projetos (nome, status, Rank, pontos, stacks e última edição), ordenada pela última edição, mais recente primeiro, com os mesmos filtros do RF-21. | Should |
| RF-23 | O sistema deve permitir cadastrar Projetos dos tipos Software (`dev`), Conteúdo, Serviço para cliente ou Geral, conforme RN-15 (só Software tem parte técnica). *(revisto na 2.0)* | Must |
| RF-24 | O sistema deve permitir criar tags durante o cadastro ou a edição de um Projeto e atribuir de 0 a 10 tags a qualquer Projeto. | Should |
| RF-25 | O sistema deve filtrar o Quadro e a visão Lista por tipo e por tag, combinados com os filtros do RF-21 e guardados na URL. | Should |
| RF-26 | O sistema deve permitir cadastrar de 0 a 20 links de referência em qualquer Projeto, conforme RN-17, e exibi-los na ficha com o tipo do endereço (YouTube, Instagram, Google Drive ou página), abrindo numa aba nova. | Should |
| RF-27 | O sistema deve exibir, numa página Tags acessível pelo menu principal, as tags do usuário em ordem alfabética, cada uma com a quantidade de Projetos que a usam; sem tags, a página explica que elas nascem no cadastro ou na edição de um Projeto. | Should |
| RF-28 | O sistema deve permitir renomear uma tag na própria linha da página Tags (Salvar, Cancelar e Esc), com a mesma regra de nome da criação (1 a 30 caracteres, sem espaços nas pontas); o nome novo vale para todos os Projetos que usam a tag, conforme RN-19. | Should |
| RF-29 | O sistema deve permitir excluir, com confirmação, uma tag que nenhum Projeto usa. | Should |
| RF-30 | O sistema deve guardar a fase de cada Projeto — Ideia, Desenho, Desenvolvimento, Pronto, Em produção, Pausado ou Encerrado —, escolhida no cadastro e mudada pelo Quadro e pelo detalhe, conforme RN-20. | Must |
| RF-31 | O sistema deve permitir dar prioridade (Alta, Média ou Baixa; padrão Média) e prazo opcional (data de 2000 a 2100) a Projetos e Tarefas, e filtrar o Quadro e a Lista por prioridade. | Must |
| RF-32 | O sistema deve permitir cadastrar, editar e excluir Clientes (nome de 2 a 120 caracteres, único sem diferenciar maiúsculas; empresa, contato e observações opcionais) e ligar cada Projeto a no máximo um Cliente, conforme RN-22. | Must |
| RF-33 | O sistema deve abrir na tela Hoje, que mostra os itens fixados, os atrasados, os que vencem em breve e os projetos parados, conforme RN-23. | Must |
| RF-34 | O sistema deve permitir fixar e soltar Projetos e Tarefas abertos no foco de Hoje, conforme RN-21. | Must |
| RF-35 | O dono deve poder gerar, na tela Configurações, uma chave pessoal de sincronia, mostrada uma única vez, ver a data do último uso e revogá-la; gerar uma nova revoga a anterior (ADR-0013). | Must |
| RF-36 | O sistema deve aceitar, pela chave, fotografias de projetos (Agora, Próximos passos, Pendências do dono, branch, PRs abertos, último CI), sessões (início, fim, duração, custo, modelos, conclusão) e agentes (nome, descrição, modelo, esforço), sem sobrescrever os campos que o dono edita. | Must |
| RF-37 | O lado do PC não deve enviar nenhum dado de pasta com `CONFIDENCIALIDADE.md` ou `_NAO_VERSIONAR`, em projetos, sessões ou registros. | Must |
| RF-38 | O sistema deve exibir no topo da Hoje há quanto tempo foi a última sincronia e, quando passar de 24 h, um aviso com texto e ícone anunciado em `role="status"`. | Must |
| RF-39 | O sistema deve listar os agentes com modelo e esforço, e as sessões com duração e custo somados por projeto e por mês (fuso America/Sao_Paulo). | Must |
| RF-40 | O sistema deve receber as linhas de `decisoes.md` e `historico.md` de cada projeto, uma a uma e de forma incremental, e mostrá-las no detalhe do Projeto, do dia mais novo para o mais velho e, no mesmo dia, da última linha do arquivo para a primeira; linha com padrão de segredo não sobe. | Should |
| RF-41 | O sistema deve mostrar cada agente com um boneco, o objetivo e o que faz, mesmo sem sincronia: primeiro os prontos, depois os enviados pelo PC sem desenho próprio (boneco neutro) e, por último, os futuros com a etiqueta "Em estudo". | Should |

## 5. Regras de negócio

| ID | Regra |
|---|---|
| RN-01 | Uma Atualização pertence a exatamente um Projeto. O vínculo pode ser alterado para outro Projeto do mesmo usuário. |
| RN-02 | Qualquer transição entre status é permitida. Entrar em `Concluído` grava a data de conclusão; sair de `Concluído` apaga essa data. Entrar em `Desenvolvimento` grava a data de ingresso (sobrescreve a anterior). |
| RN-03 | Um Projeto `Concluído` aceita novas Atualizações e **não** é reaberto automaticamente por isso. |
| RN-04 | Excluir um Projeto exclui suas Atualizações. A interface pede confirmação exibindo a quantidade de Atualizações que serão excluídas. |
| RN-05 | Stacks são normalizadas para comparação: sem espaços nas pontas, sem diferenciar maiúscula/minúscula. A primeira grafia cadastrada é a exibida. A mesma regra vale para ferramentas e tags; para tags, renomear (RN-19) troca a grafia exibida. |
| RN-06 | XP é registrado no ledger, conforme `docs/gamificacao.md`: (a) cada tipo de evento é concedido no máximo **uma vez por item**; (b) XP de conclusão é **permanente**, mesmo que o item seja excluído ou reaberto depois; (c) XP de criação é **revogado** se o item for excluído sem ter recebido XP de conclusão, inclusive as Atualizações excluídas junto com o Projeto (RN-04); (d) XP de conclusão de **Projeto** só é concedido se o Projeto estiver há **24 horas ou mais** em `Desenvolvimento`, contadas do ingresso mais recente. Conclusão que não cumpre a trava não registra evento, e uma conclusão futura que cumpra ainda pode conceder o XP. |
| RN-07 | Nível é o maior `n` (1 a 100) tal que `XP total ≥ arredondar(20 × (n − 1)^1,5)`. |
| RN-08 | Medalha e título são concedidos ao alcançar os níveis 10, 20, …, 100 e são **permanentes**. A animação de cada medalha toca uma única vez. |
| RN-09 | Rank do Aventureiro por faixa de nível: E 1–19 · D 20–29 · C 30–49 · B 50–69 · A 70–89 · S 90–100. Independe do Rank do Projeto: um personagem de qualquer Rank pode cadastrar projeto de qualquer Rank. |
| RN-10 | Maestria de uma stack = soma do XP de **conclusão de Projetos** cuja lista de stacks (no momento da conclusão) contém a stack. Nível pela mesma curva da RN-07, com **máximo no nível 50**. Atualizações não contam. |
| RN-11 | A Classe é identidade visual. **Não** altera XP, nível, Rank ou Maestria. A troca é livre e sem custo. |
| RN-12 | O atalho de teclado `C` abre a Ficha e `Esc` fecha. Com o foco num painel aberto da Ficha (menu de efeitos, troca de Classe), o `Esc` fecha o painel primeiro. O atalho é ignorado com foco em campo de texto e pode ser desligado pelo usuário (WCAG 2.1.4). |
| RN-13 | Valores de XP são inteiros, arredondados ao inteiro mais próximo (meio para cima). |
| RN-14 | Pontos do Projeto = pontos do estilo arquitetural + 5 por capacidade marcada + 2 por stack, contando só as 10 primeiras (0 a 80, valores em `docs/gamificacao.md` §1). Rank do Projeto pela faixa de pontos: E < 15 · D 15–29 · C 30–44 · B 45–59 · A 60–69 · S ≥ 70. O sistema calcula; o usuário não declara dificuldade. Só Projetos de Desenvolvimento têm Rank (RN-15). |
| RN-15 | O tipo define os campos. Desenvolvimento exige estilo arquitetural, arquitetura e de 1 a 20 stacks e tem Rank (RN-14). Geral não tem estilo, capacidades, arquitetura nem Rank, e as ferramentas são opcionais (0 a 20). |
| RN-16 | O tipo pode ser trocado na edição. De Desenvolvimento para Geral, estilo, capacidades e arquitetura são apagados depois de uma confirmação que avisa a perda; as stacks passam a valer como ferramentas. De Geral para Desenvolvimento, os campos técnicos precisam ser preenchidos. A partir do M3, o XP já concedido fica na trilha em que nasceu. |
| RN-17 | Link válido: endereço `https://` bem formado, com até 2.000 caracteres e sem usuário ou senha embutidos. O sistema nunca abre o link no servidor; na tela, o link abre numa aba nova sem dar acesso à página de origem. |
| RN-18 | (M3) Trilha **Produtividade**, só para Projetos Gerais: criar Projeto 10 XP · criar Atualização 5 · concluir Atualização 20 · concluir Projeto `60 × (1 + 0,03 × min(Atualizações concluídas, 20))`, com a trava de 24 h da RN-06d. Mesma curva de níveis da RN-07, sem medalha, título nem Rank. **Domínio por ferramenta**: a regra da RN-10 aplicada às conclusões de Projetos Gerais. Os eventos de Desenvolvimento continuam na trilha Desenvolvedor (RN-06 a RN-10). |
| RN-20 | A fase e o status de um Projeto andam juntos (compatibilidade com a v1): Ideia, Desenho e Pausado → Backlog; Desenvolvimento → Desenvolvimento; Pronto, Em produção e Encerrado → Concluído. Mudar só o status leva à fase Ideia, Desenvolvimento ou Pronto. Cada mudança de fase grava a data. |
| RN-21 | No máximo 5 itens fixados em Hoje por usuário, somando Projetos e Tarefas; o 6º é recusado com aviso. Projeto que vai para Pronto, Em produção ou Encerrado e Tarefa concluída saem do foco sozinhos (e não podem ser fixados). |
| RN-22 | Cliente guarda o mínimo para tocar um trabalho (sem CPF, RG nem endereço). O contato aparece mascarado nas listas (`a***@dominio`, `•••• 1234`) e inteiro só no detalhe; nunca vai para log. Excluir um Cliente deixa os Projetos dele sem cliente. |
| RN-23 | Na tela Hoje, "hoje" é o dia de São Paulo. Atrasado: prazo antes de hoje. Vencendo: prazo de hoje até 3 dias depois. Parado: Projeto em Desenho ou Desenvolvimento sem mudança há 14 dias ou mais; a última mudança é a edição no painel ou a data do `Mapa/` enviada pela sincronia (vale até o fim do dia; data no futuro não conta), a que for mais nova. Itens concluídos não aparecem; um item fixado aparece só em "Foco do dia". |
| RN-19 | Renomear uma tag para um nome que já é de outra tag do usuário (comparação da RN-05) **junta** as duas, depois de uma confirmação que mostra quantos Projetos serão movidos: os Projetos passam para a tag existente, que fica com a grafia digitada; um Projeto que tinha as duas fica com uma só; a tag renomeada deixa de existir. A junção não pode ser desfeita. Trocar só maiúsculas e minúsculas renomeia a mesma tag. |

## 6. Classes

| Chave | Nome | Área |
|---|---|---|
| `arquimago_dados` | Arquimago de Dados | Dados, BI, engenharia e análise de dados |
| `guerreiro_backend` | Guerreiro do Backend | APIs, servidores, banco de dados |
| `arqueiro_frontend` | Arqueiro do Frontend | Interfaces web |
| `lamina_arcana_fullstack` | Lâmina Arcana Full Stack | Full stack |
| `paladino_devops` | Paladino DevOps | Infraestrutura, CI/CD, cloud, SRE |
| `sombra_seguranca` | Sombra da Segurança | Segurança de aplicações, pentest |
| `invocador_ia` | Invocador de IA | IA, machine learning, LLMs |
| `bardo_experiencia` | Bardo da Experiência | UI/UX, design de produto |

## 7. Requisitos não funcionais

| ID | Categoria | Requisito |
|---|---|---|
| RNF-01 | Segurança | Toda rota exige autenticação; a única exceção à sessão é `POST /api/sincronizar`, que autentica pela chave de sincronia (ADR-0013), com no máximo 30 envios por hora e lote de até 256 KB. Cadastro público desativado. Acesso validado em três camadas: provedor (cadastro fechado), aplicação (allowlist por ID do GitHub) e banco (RLS `user_id = auth.uid()` em todas as tabelas). |
| RNF-02 | Acessibilidade | WCAG 2.2 nível AA (2.1 até a 1.x). Com `prefers-reduced-motion`, toda animação exibe diretamente o estado final. |
| RNF-03 | Responsividade | Todas as funcionalidades utilizáveis a partir de 360 px de largura, sem rolagem horizontal. |
| RNF-04 | Desempenho | Listagem de Projetos em até 1 s no p95, com até 500 Projetos e 5.000 Atualizações. |
| RNF-05 | Datas | Armazenamento em UTC (`timestamptz`); exibição no fuso `America/Sao_Paulo`. |
| RNF-06 | Privacidade | Nenhum dado pessoal em log. Repositório público contém apenas dados fictícios. |
| RNF-07 | Disponibilidade | Sem SLA (plano gratuito). Mitigações: keepalive diário contra a pausa por inatividade e export JSON como backup (ADR-0006). |

## 8. Critérios de aceite

### RN-14 (Rank do Projeto)

```gherkin
Cenário: o Rank sai da conta, não de uma escolha
  Dado um Projeto Monolito com Autenticação, Banco de dados, Integração com API externa e CI/CD e 6 stacks
  Quando o usuário o cadastra
  Então o Projeto soma 37 pontos (estilo 5, capacidades 20, stacks 12) e é Rank C
  E a tela mostra a conta de cada fator

Cenário: fronteiras das faixas
  Dado um Projeto com 14 pontos, outro com 15, outro com 69 e outro com 70
  Então os Ranks são E, D, A e S, nessa ordem

Cenário: arquitetura em branco
  Dado o formulário de Projeto com a estrutura/arquitetura só com espaços
  Quando o usuário envia
  Então o campo mostra "Descreva a estrutura e a arquitetura do projeto."
  E nada é gravado
```

### RF-20 a RF-22 (Quadro)

```gherkin
Cenário: arrastar muda o status sem abrir a edição
  Dado um Projeto no Backlog
  Quando o usuário arrasta o cartão para "Em desenvolvimento" (mouse ou toque longo)
  Então o cartão aparece na coluna nova na hora e continua lá ao recarregar
  E a data de ingresso em Desenvolvimento é gravada (RN-02)

Cenário: mover só com o teclado
  Dado o foco no botão "Mover" de um cartão
  Quando o usuário escolhe "Para Concluídas"
  Então o cartão vai para Concluídas, a mudança é anunciada e o foco fica no botão do cartão

Cenário: servidor recusa ou rede cai
  Quando a gravação do movimento falha
  Então o cartão volta à coluna de origem e um alerta explica que o projeto não foi movido

Cenário: filtro na URL
  Dado o filtro de texto "gestor"
  Quando o usuário recarrega a página
  Então o filtro continua aplicado
  E, sem nenhum resultado, aparece "Nenhum projeto com esses filtros." com "Limpar filtros"
```

### RF-23 a RF-26 (tipos, tags e links)

```gherkin
Cenário: Projeto Geral sem a parte técnica
  Dado o formulário de Projeto com o tipo Geral
  Quando o usuário envia nome, descrição e status, sem ferramentas e sem arquitetura
  Então o Projeto é gravado sem estilo, capacidades, arquitetura e Rank
  E a ficha mostra "Geral" no lugar do Rank

Cenário: Desenvolvimento continua exigindo a arquitetura
  Dado o formulário de Projeto com o tipo Desenvolvimento
  Quando o usuário envia a estrutura/arquitetura só com espaços
  Então o campo mostra "Descreva a estrutura e a arquitetura do projeto."

Cenário: link que não é https
  Dado um link "javascript:alert(1)" ou "http://exemplo.com"
  Quando o usuário envia o formulário
  Então aparece "Link 1: o endereço precisa começar com https:// e ser válido."
  E nada é gravado

Cenário: troca de Desenvolvimento para Geral
  Dado um Projeto de Desenvolvimento em edição
  Quando o usuário escolhe o tipo Geral
  Então um aviso diz que estilo, capacidades e arquitetura serão apagados
  E salvar só fica disponível depois de marcar "Entendi"

Cenário: filtro por tag na URL
  Dado o filtro de tag "Revenda"
  Quando o usuário recarrega a página
  Então o filtro continua aplicado
```

### RF-27 a RF-29 e RN-19 (tags)

```gherkin
Cenário: renomear para um nome livre
  Dado a tag "Vidos" usada por 1 Projeto
  Quando o usuário a renomeia para "Vídeos"
  Então o Projeto passa a mostrar a tag "Vídeos"
  E a tag "Vidos" não aparece mais na página Tags

Cenário: renomear para um nome que já existe junta as tags
  Dado a tag "Revnda" usada por 2 Projetos, um deles também com a tag "Revenda"
  Quando o usuário renomeia "Revnda" para "revenda"
  Então aparece a confirmação de que os 2 Projetos passam para "Revenda" e "Revnda" deixa de existir
  E, ao confirmar, os 2 Projetos ficam com uma única tag "revenda"
  E a tag "Revnda" deixa de existir

Cenário: nome fora da regra
  Dado a edição do nome de uma tag
  Quando o usuário salva um nome só com espaços ou com 31 caracteres
  Então o campo mostra "A tag precisa ter de 1 a 30 caracteres."
  E nada é gravado

Cenário: excluir só tag sem uso
  Dado uma tag usada por 0 Projetos e outra usada por 1 Projeto
  Então só a tag sem uso oferece "Excluir"
  E, se a tag voltar a ser usada antes da confirmação, o sistema recusa a exclusão e explica o motivo
```

### RN-06 (XP)

```gherkin
Cenário: concluir projeto após a trava
  Dado um Projeto Rank B, em Desenvolvimento há 25 horas, com 7 Atualizações concluídas
  Quando o usuário o marca como Concluído
  Então o ledger registra 157 XP de conclusão para o Projeto

Cenário: reconcluir não duplica XP
  Dado um Projeto que já recebeu XP de conclusão
  Quando o usuário o reabre e o conclui novamente
  Então nenhum novo evento de conclusão é registrado

Cenário: excluir projeto concluído preserva XP
  Dado um Projeto que já recebeu XP de criação e de conclusão
  Quando o usuário o exclui
  Então o XP total do personagem não diminui

Cenário: excluir projeto não concluído revoga XP de criação
  Dado um Projeto em Backlog que concedeu 10 XP de criação
  Quando o usuário o exclui
  Então o XP total do personagem diminui em 10

Cenário: concluir antes da trava não concede XP
  Dado um Projeto em Desenvolvimento há 2 horas
  Quando o usuário o marca como Concluído
  Então o status muda para Concluído
  E nenhum evento de conclusão é registrado
  E a interface informa que a recompensa exige 24 h em Desenvolvimento e quantas horas faltaram

Cenário: excluir projeto revoga a criação das Atualizações que saem junto
  Dado um Projeto em Backlog com 2 Atualizações, uma delas concluída
  Quando o usuário exclui o Projeto
  Então o XP total diminui em 10 (Projeto) + 5 (Atualização não concluída)
  E o XP de criação e de conclusão da Atualização concluída permanece

Cenário: concluir mostra o XP ganho
  Dado um Projeto que cumpre a trava e ainda não recebeu XP de conclusão
  Quando o usuário o conclui pelo Quadro ou pela ficha
  Então a interface mostra o XP ganho e o HUD atualiza o XP e o nível

Cenário: reconcluir informa que o XP já foi recebido
  Dado um Projeto que já recebeu XP de conclusão
  Quando o usuário o reabre e o conclui de novo
  Então a interface informa que o XP deste Projeto já foi recebido
```

### RN-18 (trilha Produtividade)

```gherkin
Cenário: Projeto Geral rende XP na trilha Produtividade
  Dado um Projeto Geral, em Desenvolvimento há 25 horas, com 5 Atualizações concluídas
  Quando o usuário o marca como Concluído
  Então o ledger registra 69 XP de conclusão na trilha Produtividade
  E o XP da trilha Desenvolvedor não muda

Cenário: Produtividade só aparece no HUD com XP
  Dado um usuário sem XP na trilha Produtividade
  Então o HUD não mostra a linha de Produtividade
  Quando ele cria um Projeto Geral
  Então o HUD mostra "Produtividade" no nível 1 com 10 XP

Cenário: trocar o tipo não move o XP
  Dado um Projeto Geral que já concedeu 10 XP de criação na Produtividade
  Quando o usuário o troca para Desenvolvimento
  Então os 10 XP continuam na trilha Produtividade
```

### RF-14 (export JSON)

```gherkin
Cenário: o arquivo traz todos os dados do usuário e só os dele
  Dado um usuário logado com Projetos, Atualizações, tags e links
  E outro usuário com dados próprios
  Quando ele aciona "Baixar JSON" em Configurações
  Então recebe o arquivo "painel-trabalho-gestao-AAAA-MM-DD.json", com a data de São Paulo
  E o arquivo é JSON válido, com o formato "gestor-projetos-rpg/export" na versão 5
  E traz todas as linhas dele de cada tabela, e nenhuma do outro usuário
  E não traz e-mail, login do GitHub nem o id da conta

Cenário: tabela grande vem inteira
  Dado um usuário com 1.500 registros de sincronia
  Quando ele exporta os dados
  Então o arquivo traz os 1.500 registros

Cenário: sem sessão não há dados
  Dado um visitante sem sessão
  Quando ele pede o endereço do export
  Então não recebe nenhum dado

Cenário: falha ao gerar
  Dado que o banco não responde
  Quando o usuário aciona "Baixar JSON"
  Então vê uma mensagem genérica de falha
  E nenhum arquivo é baixado
```

## 9. Fora de escopo

**Na 2.0:** sincronia com as sessões de trabalho locais (Fase 2) · mais de um contato por Cliente · documentos do Cliente (CPF, CNPJ, endereço) · tema claro.

**Na v1:**

Importar (restaurar) o arquivo do export · Ideia como entidade própria · multiusuário e compartilhamento · reordenar cartões dentro da mesma coluna · conquistas além de medalhas · anexos e imagens · notificações · integração com GitHub (além do login) · uso offline · tema claro · bônus de Classe · excluir tag em uso · tags em Atualizações · pré-visualização de links (vídeo embutido ou leitura do título) · medalhas, títulos e Rank na trilha Produtividade.

## 10. Questões em aberto

Nenhuma no fechamento da baseline 1.0.

## 11. Rastreabilidade

| Requisito | Marco | Verificação |
|---|---|---|
| RF-13 | M1a | E2E do retorno do OAuth + allowlist |
| RF-01..04, RN-02, RN-04 (sem Atualizações), RN-05 | M1b | E2E (Playwright + axe) + pgTAP (RLS, trigger, função) |
| RF-05..09, RF-10 (Atualizações por status e por Projeto), RN-01, RN-03, RN-04 (contagem de Atualizações) | M2 | pgTAP (RLS, trigger, cascata) + unitário (validação, filtros, paginação) + E2E (ficha, página geral, axe) |
| RF-10 (Projetos por status), RF-11 | M1c | Colunas e filtros do Quadro (RF-21): E2E do M1c |
| RF-23, RF-24, RF-26, RN-15, RN-16, RN-17, RF-03 (edição sem status) | 1.4, parte 1 | Unitário (domínio, validação, dados) + pgTAP (CHECKs, RLS e `salvar_missao_v5`) + E2E (cadastro Geral, link recusado, troca de tipo, 360 px, axe) |
| RF-25 | 1.4, parte 2 | Unitário (filtros) + E2E (URL, axe) |
| RF-27, RF-28, RF-29, RN-19 | 1.5 | Unitário (validação, dados) + pgTAP (`renomear_tag`, policies de alterar e excluir) + E2E (juntar, teclado, nome inválido, excluir sem uso, 360 px, axe) |
| RF-12, RN-06, RN-07, RN-09, RN-13, RN-18, RN-10 (snapshot) | M3 | Unitário (domínio) + pgTAP (RLS do ledger, trigger de revogação, funções atômicas) + E2E (HUD, trava, aviso, 360 px, axe) |
| RF-15, RF-17, RF-18, RN-11, RN-08 (medalha permanente) | M4 | Unitário (medalhas, validação, dados) + pgTAP (`registrar_nivel_maximo`) + E2E (1º acesso, troca, galeria, 360 px, axe) |
| RF-16, RF-19, RN-08 (animação), RN-10 (cálculo e exibição), RN-12 | M5 | Unitário (Maestria, conquista pendente, atalho, dados, validação) + pgTAP (`marcar_conquista_vista`, `maestria()`) + E2E (C/Esc, campo de texto, atalho desligado, Maestria, Janela do Sistema, cinemática com menos movimento, fila, 360 px, axe) |
| RNF-07 (keepalive) | M1b | Crons na Vercel + log de execução |
| RN-14, campos do Projeto (estilo, capacidades, arquitetura obrigatória) | M1c | Unitário (domínio e validação) + pgTAP (CHECKs e `salvar_missao_v5`) + E2E |
| RF-20, RF-21, RF-22 | M1c | Unitário (filtros) + E2E (mouse, toque emulado, teclado, falha do servidor, URL e axe) |
| RF-14, RNF-07 (export) | M6 | pgTAP (`exportar_dados`: isolamento, `anon`, 1.500 registros) + unitário (envelope, nome do arquivo, rota) + E2E (download, conteúdo, falha, teclado, 360 px, axe) |
| RF-30, RF-31, RF-23 (4 tipos), RN-20 | 2.0 | pgTAP (`painel_v2.test.sql`: trigger fase ↔ status, `salvar_missao_v5`) + unitário (domínio, validação, dados, filtros) + E2E |
| RF-32, RN-22 | 2.0 | pgTAP (RLS e grants de `clientes`, `on delete set null`) + unitário (validação, máscara) + E2E |
| RF-33, RF-34, RN-21, RN-23 | 2.0 | pgTAP (limite GF001, soltar ao concluir) + unitário (`montarHoje`, `ultimaMudanca`, `carregarHoje`) + E2E |
| RF-35, RF-36, RNF-01 (chave) | 2.1 | pgTAP (`sincronia.test.sql`: chave errada, revogada, de outro usuário, 31º envio, lote fora do formato, idempotência, campos do dono intactos) + unitário (rota: tamanho, chave, Zod, mapeamento de respostas) + E2E (gerar e revogar) |
| RF-37, RF-40 | 2.1 | pytest no DevNine Agent (`test_sincronizar.py`: pasta marcada fora de projetos, sessões e registros; linha com segredo fora; CA-9) + pgTAP e unitário (ordem das linhas do mesmo dia) |
| RF-38, RF-39 | 2.1 | Unitário (aviso 23 h × 25 h; soma 60 min e US$ 6 em novembro) + E2E (Agentes, Sessões, aviso, axe, 360 px) |
| RF-41 | 2.2 | Unitário (`equipe.test.ts`: ordem, junção, neutro, em estudo; `filhote-agente.test.ts`: desenho próprio, sem estilo inline) + E2E (Agentes sem e com sincronia, axe, 360 px) |
| RNF-01..06 | Todos | CI + revisão |
