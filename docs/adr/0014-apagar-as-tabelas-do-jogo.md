# ADR-0014: Apagar as tabelas do jogo em dois deploys

- **Status:** aceito
- **Data:** 2026-12-31

## Contexto
O ADR-0012 deixou as tabelas e funções do jogo no banco para permitir o rollback à v1.0.2 e marcou a remoção para a Fase 3, com o aval do dono. O Painel está em produção desde dezembro de 2026, e o dono aprovou apagar. Duas partes do app ainda dependiam delas: o login gravava uma linha em `personagem`, e a exportação exigia `personagem` e `eventos_xp`. O trigger `revogar_xp_de_criacao` também impedia apagar, pela API de Auth, um usuário com projetos.

O deploy aplica a migration antes de trocar o app (`operacao.md` §4), e o rollback reverte só o app.

## Decisão
1. **2.2.2:** o login não grava mais em `personagem`, e a exportação aceita o banco com ou sem o jogo. Nada é apagado.
2. **2.3.0:** a migration `apagar_tabelas_do_jogo` remove os triggers, as dez funções e as duas tabelas, sem `CASCADE`. A exportação passa à versão 5.
3. Antes do deploy da 2.3.0, o dono baixa o JSON em Configurações. É a única cópia das linhas apagadas.

## Alternativas consideradas
- **Tudo num deploy:** descartado. O login da versão no ar quebraria entre a migration e a troca do app, e também num rollback.
- **`drop ... cascade`:** descartado. Apagaria em silêncio o que ainda dependesse do jogo; sem ele, a migration falha inteira.
- **Mover as tabelas para outro schema:** descartado. Mantém o custo de manutenção que a fase quer tirar.
- **Tirar também a coluna `status` dos projetos:** descartado. As datas de início e conclusão dependem dela, e ela não é parte do jogo.

## Consequências
- Positivas: apagar uma conta pela API de Auth volta a funcionar; saem 2 tabelas e 10 funções sem uso.
- Negativas: não há mais rollback para antes da 2.2.2. As linhas do jogo só voltam do JSON.
