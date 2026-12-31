# ADR-0012: Painel de Trabalho e Gestão — gestão no lugar do jogo, em três fases

- **Status:** aceito; a Fase 3 está no [ADR-0014](0014-apagar-as-tabelas-do-jogo.md)
- **Data:** 2026-12-03

## Contexto
O Gestor de Projetos (v1.0.2) organizava projetos de programação com progressão estilo RPG (XP, níveis, Rank, medalhas, Classes). O dono passou a usá-lo para todo o trabalho — software, conteúdo, serviços para clientes — e precisa de visibilidade e foco, não de recompensa: ver tudo num lugar, por fase, com prioridade e prazo, os clientes de cada trabalho e o que pede atenção hoje. A v1 está em produção com dados reais e precisa continuar restaurável (rollback) enquanto a v2 se prova.

## Decisão
O produto vira **Painel de Trabalho e Gestão**, entregue em três fases:

1. **Gestão (2.0.0):** o jogo sai da interface; entram fases, prioridade, prazo, clientes e a tela Hoje. A migration é só de expansão: as tabelas e funções do jogo continuam no banco, sem uso pela v2, e um trigger mantém `fase` e o `status` da v1 em sincronia nos dois sentidos — a v1 volta a funcionar se o deploy for revertido.
2. **Sincronia (2.1.0):** o que acontece nas sessões de trabalho locais sobe para o Painel por uma chave pessoal revogável.
3. **Limpeza (2.2.0):** as tabelas e funções do jogo são apagadas (contração), só depois de a v2 se provar em uso e com o aval do dono.

Decisões de desenho da Fase 1 (citadas no código como D1…D15):

| # | Decisão |
|---|---|
| D1 | Ordem das fases: Gestão → Sincronia → Limpeza. |
| D2 | Gamificação sai da interface na Fase 1; as tabelas ficam até a Fase 3. |
| D3 | Projeto com 7 fases: Ideia, Desenho, Desenvolvimento, Pronto, Em produção, Pausado, Encerrado. |
| D4 | Tipos: Software (`dev`, com parte técnica), Conteúdo, Serviço para cliente e Geral. |
| D5 | Hoje: até 5 itens fixados + atrasados + vencendo em até 3 dias (fuso de São Paulo) + projetos parados. |
| D6 | Clientes: nome, empresa, um contato e observações; sem CPF; contato mascarado nas listas. |
| D7 | Sincronia por chave pessoal (só o hash no banco), revogável. |
| D8 | Sincronia manda o retrato completo, nunca o texto das conversas; pastas confidenciais ficam fora. |
| D9 | Sincronia ao fim de cada sessão, com limite de tempo e alerta depois de 24 h sem sincronizar. |
| D10 | O lado local da sincronia mora no repositório de ferramentas do dono, não aqui. |
| D11 | A sincronia nunca sobrescreve campos que o dono preenche. |
| D12 | Renome em código e documentação já; repositório, URL e OAuth por lista de verificação. |
| D13 | Visual sóbrio: tema escuro, fontes e tokens mantidos; saem janelas do Sistema, partículas, cinemática e metálicos; barra lateral no desktop e barra inferior no celular; WCAG 2.2 AA. |
| D14 | Versões: 2.0.0, 2.1.0 e 2.2.0 por fase. |
| D15 | Tarefas mantêm os 3 status e ganham prioridade e prazo. |

## Alternativas consideradas
- **Projeto novo do zero:** descartado — refaria autenticação, RLS, CI, deploy e export que já estão provados em produção.
- **Manter o jogo como opção ligável:** descartado — dobra a superfície de teste e o dono pediu "menos jogo, mais gestão".
- **Apagar as tabelas do jogo já na 2.0.0:** descartado — tiraria o rollback para a v1; a contração fica para a Fase 3.
- **Status de 3 valores ampliado em vez de uma coluna `fase`:** descartado — a v1 em produção só entende os 3 status; uma coluna nova sincronizada por trigger mantém as duas versões funcionando.

## Consequências
- Positivas: o rollback para a v1.0.2 continua possível durante a Fase 1; o foco do dia vira tela inicial; clientes entram com minimização de dado pessoal.
- Negativas: até a Fase 3 o banco carrega tabelas e funções sem uso pela interface (custo de leitura e de manutenção); o trigger fase ↔ status é uma regra a mais para entender.
- Neutras: no código, as entidades continuam `Missao` e `Atualizacao`; a interface diz Projeto e Tarefa.

## Rever quando
- A Fase 3 for aprovada (este ADR ganha o sucessor que registra a contração).
- O Painel passar a ter mais de um usuário.
