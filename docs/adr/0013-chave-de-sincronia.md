# ADR-0013: Chave pessoal de sincronia para o PC gravar fotografias

- **Status:** aceito
- **Data:** 2026-12-04

## Contexto
A Fase 2 do Painel (ADR-0012) traz para a nuvem o estado dos projetos do PC do dono: o `Mapa/` de cada pasta, as sessões do Claude Code com custo e duração, os agentes, e as linhas de decisões e histórico. Quem envia é um script no PC (`sincronizar` do DevNine Agent), sem navegador e sem usuário logado. Até aqui toda escrita no banco passava pela sessão do GitHub e pelo RLS `user_id = auth.uid()` (RNF-01), e o app nunca teve `service_role`.

## Decisão
1. **Chave pessoal de sincronia.** O dono gera a chave na tela Configurações: 32 bytes de `crypto.randomBytes`, em base64url com o prefixo `pts_`. Ela aparece **uma vez**. O banco guarda só o SHA-256 em hexadecimal (`chaves_sincronia.hash`), e nenhum papel tem `select` nessa coluna. Existe no máximo uma chave ativa por usuário: gerar uma nova revoga a anterior. Revogar é um clique.
2. **Poder único.** A chave serve apenas para chamar `public.sincronizar(p_chave, p_lote)`. A função é `SECURITY DEFINER` com `search_path = ''`, e só `anon` tem `execute`. Ela confere o hash e grava **só** nas tabelas `sinc_*`, usando o `user_id` do dono da chave. A única outra escrita fora dessas tabelas é criar em `projetos` um projeto que ainda não existe, com valores padrão. Os campos que o dono edita nunca são sobrescritos (D11).
3. **Defesa em profundidade.** A rota `POST /api/sincronizar` é pública no proxy e lê a chave do cabeçalho `Authorization: Bearer`. Antes de ler o corpo, ela barra pelo tamanho (≤ 256 KB) e depois valida o formato com Zod. Como a Data API do Supabase também é pública, a função **repete** as conferências de tamanho, formato e limite. Chamá-la direto não pula nenhuma regra.
4. **Limite de uso.** São no máximo 30 envios por hora por chave, contados no banco (`sinc_envios`) sob trava transacional por chave. Um contador em memória não funcionaria na Vercel, onde cada requisição pode cair numa instância diferente.
5. **Respostas sem detalhe.** A rota devolve `200 {status:'ok'}`, `400 lote-invalido`, `401 nao-autorizado`, `413 lote-grande`, `429 excesso` ou `500 falha`. O log registra só o código do evento, nunca a chave nem o lote.

## Modelo de ameaça (STRIDE na fronteira PC → rota → função)
| Ameaça | Controle |
|---|---|
| Falsificação: alguém grava sem a chave | Hash conferido na função; 401 sem diferença entre chave inexistente e revogada |
| Adulteração dos dados do dono | Escrita restrita às tabelas `sinc_*` e à criação de projeto ausente; os campos do dono nunca são tocados |
| Vazamento da chave | Só o hash fica no banco; a chave mora no arquivo de ambiente do DevNine Agent, fora do Git; revogação imediata. O poder dela se limita a gravar fotografias falsas |
| Negação de serviço | Corte por tamanho antes do corpo, 256 KB na função, 30/h por chave |
| Elevação: usar a função para ler ou gravar outra tabela | `search_path` vazio, nomes qualificados, sem SQL dinâmico; `revoke` de `public` e `authenticated` |
| Projeto confidencial vaza | Filtro no PC (RF-37), com teste; a nuvem nunca recebe a pasta marcada |

## Alternativas descartadas
- **Chave `service_role` no PC:** dá acesso total ao banco e viola o menor privilégio.
- **Sessão do GitHub no PC:** dura 12 h e não existe login de máquina.
- **Repositório intermediário** (o script commita JSON e o app lê pela API do GitHub): exige uma chave com escopo de repositório, mais poderosa que esta, e adiciona atraso e uma segunda integração.
- **Guardar a chave no Windows Credential Manager (`keyring`):** é mais forte que um arquivo, mas traz dependência nova. Fica como evolução se a chave vazar algum dia.

## Consequências
- O RNF-01 ganha uma exceção documentada: `/api/sincronizar` autentica pela chave, não pela sessão.
- É a primeira função `SECURITY DEFINER` sem `auth.uid()`. O pgTAP cobre chave errada, chave revogada, chave de outro usuário, limite por hora e lote fora do formato.
- Reverter significa revogar as chaves, tirar a rota do proxy e fazer `revoke execute` da função. As tabelas `sinc_*` podem ficar sem uso até uma migration de contração.
