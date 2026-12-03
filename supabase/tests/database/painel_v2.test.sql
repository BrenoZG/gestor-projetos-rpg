-- Testes da Fase 1 do Painel v2 (pgTAP): clientes e RLS, fase ↔ status,
-- limite de 5 fixados, cliente de outro usuário e salvar_missao_v5.
-- Usuários fictícios: A é o dono testado, B é o "outro usuário". Os dados de B
-- são gravados como postgres, com ids fixos, para A tentar usá-los.
begin;
select plan(28);

insert into auth.users (id) values
  ('00000000-0000-4000-8000-00000000000a'),
  ('00000000-0000-4000-8000-00000000000b');

insert into public.clientes (id, user_id, nome, contato) values
  ('00000000-0000-4000-8000-0000000000c1', '00000000-0000-4000-8000-00000000000b', 'Cliente de B', 'b@exemplo.com');

-- Estrutura e privilégios
select has_table('public', 'clientes', 'a tabela clientes existe');
select ok(
  (select relrowsecurity from pg_class where oid = 'public.clientes'::regclass),
  'RLS está habilitado em clientes'
);
select ok(
  not has_table_privilege('anon', 'public.clientes', 'select, insert, update, delete'),
  'anon não tem nenhum privilégio em clientes'
);
select ok(
  not has_column_privilege('authenticated', 'public.clientes', 'user_id', 'insert')
  and not has_column_privilege('authenticated', 'public.projetos', 'fase_alterada_em', 'update'),
  'o dono do cliente e a data da fase nunca vêm do cliente'
);
select ok(
  not has_function_privilege('anon', 'public.salvar_missao_v5(uuid, text, text, text, text, text, text[], text, text, date, uuid, text[], text[], jsonb)', 'execute'),
  'anon não executa salvar_missao_v5'
);

-- A, logado.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);

select is((select count(*)::int from public.clientes), 0, 'A não enxerga o cliente de B');
insert into public.clientes (nome, empresa, contato) values ('Loja Ana', 'Ana ME', '(11) 91234-5678');
select is((select count(*)::int from public.clientes), 1, 'A enxerga o próprio cliente');
select throws_ok(
  $$insert into public.clientes (nome) values ('loja ana')$$,
  '23505', null, 'nome de cliente repetido (sem diferenciar caixa) é recusado'
);

-- salvar_missao_v5: tipos novos sem parte técnica, fase inicial e cliente.
select lives_ok(
  $$select public.salvar_missao_v5(null, 'conteudo', 'Série de vídeos', 'Episódios', null, null, '{}',
    'desenho', 'alta', '2026-12-10', (select id from public.clientes where nome = 'Loja Ana'), '{}', '{}', '[]')$$,
  'cria projeto de Conteúdo com fase, prioridade, prazo e cliente'
);
select is(
  (select status from public.projetos where nome = 'Série de vídeos'), 'backlog',
  'fase Desenho deriva o status backlog (compatível com a v1)'
);
select ok(
  (select fase_alterada_em is not null and prioridade = 'alta' and prazo = '2026-12-10'
   from public.projetos where nome = 'Série de vídeos'),
  'a data da fase, a prioridade e o prazo são gravados na criação'
);
select throws_ok(
  $$select public.salvar_missao_v5(null, 'geral', 'Sem fase', 'x', null, null, '{}',
    null, null, null, null, '{}', '{}', '[]')$$,
  '22023', null, 'criar sem fase inicial é recusado'
);
select throws_ok(
  $$select public.salvar_missao_v5(null, 'servico', 'Com cliente alheio', 'x', null, null, '{}',
    'ideia', null, null, '00000000-0000-4000-8000-0000000000c1', '{}', '{}', '[]')$$,
  'P0002', null, 'vincular o cliente de outro usuário é recusado'
);
select public.salvar_missao_v5(null, 'conteudo', 'Conteúdo técnico', 'x', 'arq', 'script', '{}',
  'ideia', null, null, null, '{}', '{}', '[]');
select ok(
  (select arquitetura is null and estilo_arquitetural is null from public.projetos where nome = 'Conteúdo técnico'),
  'fora de Software a parte técnica enviada é descartada'
);

-- Fase → status e status → fase (v1 depois de um rollback).
update public.projetos set fase = 'em_producao' where nome = 'Série de vídeos';
select ok(
  (select status = 'concluido' and concluido_em is not null from public.projetos where nome = 'Série de vídeos'),
  'Em produção deriva status concluido e grava a conclusão'
);
update public.projetos set fase = 'pausado' where nome = 'Série de vídeos';
select ok(
  (select status = 'backlog' and concluido_em is null from public.projetos where nome = 'Série de vídeos'),
  'Pausado deriva status backlog e limpa a conclusão'
);
update public.projetos set status = 'desenvolvimento' where nome = 'Série de vídeos';
select is(
  (select fase from public.projetos where nome = 'Série de vídeos'), 'desenvolvimento',
  'mudar só o status (caminho da v1) leva a fase junto'
);

-- Apagar o cliente deixa o projeto sem cliente.
delete from public.clientes where nome = 'Loja Ana';
select ok(
  (select cliente_id is null from public.projetos where nome = 'Série de vídeos'),
  'apagar o cliente deixa o projeto sem cliente'
);

-- Limite de 5 fixados, somando projetos e tarefas.
select public.salvar_missao_v5(null, 'geral', 'Projeto ' || n, 'x', null, null, '{}', 'ideia', null, null, null, '{}', '{}', '[]')
from generate_series(1, 4) as n;
update public.projetos set fixado_hoje = true where nome like 'Projeto %';
insert into public.atualizacoes (projeto_id, titulo, descricao, fixado_hoje)
select id, 'Tarefa fixada', 'x', true from public.projetos where nome = 'Projeto 1';
select is(
  (select (select count(*) from public.projetos where fixado_hoje) + (select count(*) from public.atualizacoes where fixado_hoje))::int,
  5, 'cabem 5 itens fixados'
);
select throws_ok(
  $$update public.projetos set fixado_hoje = true where nome = 'Série de vídeos'$$,
  'GF001', null, 'o 6º item fixado é recusado'
);
update public.atualizacoes set status = 'concluido' where titulo = 'Tarefa fixada';
select ok(
  (select not fixado_hoje from public.atualizacoes where titulo = 'Tarefa fixada'),
  'tarefa concluída sai de Hoje sozinha'
);
select lives_ok(
  $$update public.projetos set fixado_hoje = true where nome = 'Série de vídeos'$$,
  'a vaga liberada aceita outro item'
);
update public.projetos set fase = 'pronto' where nome = 'Projeto 2';
select ok(
  (select not fixado_hoje from public.projetos where nome = 'Projeto 2'),
  'projeto Pronto sai de Hoje sozinho'
);
update public.projetos set fase = 'em_producao' where nome = 'Projeto 3';
select ok(
  (select not fixado_hoje from public.projetos where nome = 'Projeto 3'),
  'projeto Em produção também sai de Hoje (não fica ocupando vaga escondido)'
);

-- B não altera o que é de A, nem A o que é de B.
select is(
  (select count(*)::int from public.projetos where user_id = '00000000-0000-4000-8000-00000000000b'),
  0, 'A não enxerga projetos de B'
);
update public.clientes set nome = 'Tomado' where id = '00000000-0000-4000-8000-0000000000c1';
reset role;
select is(
  (select nome from public.clientes where id = '00000000-0000-4000-8000-0000000000c1'), 'Cliente de B',
  'A não altera o cliente de B'
);

-- Export inclui os clientes do usuário, e só os dele.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);
select is(
  jsonb_array_length(public.exportar_dados() -> 'clientes'), 1, 'o export de B traz o cliente de B'
);
select ok(
  not ((public.exportar_dados() -> 'clientes' -> 0) ? 'user_id'),
  'o export não leva o user_id'
);
reset role;

select * from finish();
rollback;
