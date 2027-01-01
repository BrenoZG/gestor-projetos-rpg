-- Limites que só o app conferia e agora o banco também garante (pgTAP): até 10
-- tags (RF-24) e 20 stacks (RN-15) por projeto, e prazo de 2000 a 2100 (RF-31).
-- As gravações vão direto nas tabelas, como faria quem chama a API sem o app.
begin;
select plan(19);

insert into auth.users (id) values ('00000000-0000-4000-8000-00000000000a');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);

select public.salvar_missao_v5(null, 'geral', 'Projeto cheio', 'x', null, null, '{}', 'ideia', 'media', null, null, '{}', '{}', '[]');
select public.salvar_missao_v5(null, 'geral', 'Projeto vizinho', 'x', null, null, '{}', 'ideia', 'media', null, null, '{}', '{}', '[]');
insert into public.tags (nome) select 'tag ' || n from generate_series(1, 11) as n;
insert into public.stacks (nome) select 'stack ' || n from generate_series(1, 21) as n;

-- Tags (RF-24)
select throws_ok(
  $$insert into public.projeto_tags (projeto_id, tag_id)
    select p.id, t.id from public.projetos p, public.tags t where p.nome = 'Projeto cheio'$$,
  '23514', null, '11 tags num comando só são recusadas'
);
select lives_ok(
  $$insert into public.projeto_tags (projeto_id, tag_id)
    select p.id, t.id from public.projetos p, public.tags t where p.nome = 'Projeto cheio' and t.nome <> 'tag 11'$$,
  '10 tags são aceitas'
);
select throws_ok(
  $$insert into public.projeto_tags (projeto_id, tag_id)
    select p.id, t.id from public.projetos p, public.tags t where p.nome = 'Projeto cheio' and t.nome = 'tag 11'$$,
  '23514', null, 'a 11ª tag sozinha é recusada'
);
select lives_ok(
  $$insert into public.projeto_tags (projeto_id, tag_id)
    select p.id, t.id from public.projetos p, public.tags t where p.nome = 'Projeto vizinho' and t.nome = 'tag 11'$$,
  'o limite é por projeto: o vizinho aceita a tag'
);
select lives_ok(
  $$select public.salvar_missao_v5((select id from public.projetos where nome = 'Projeto cheio'), 'geral', 'Projeto cheio',
    'x', null, null, '{}', null, 'media', null, null, '{}', (select array_agg(nome) from public.tags where nome <> 'tag 1'), '[]')$$,
  'com 10 tags, salvar pelo app trocando uma continua funcionando'
);
select is(
  (select count(*)::int from public.projeto_tags pt join public.projetos p on p.id = pt.projeto_id where p.nome = 'Projeto cheio'),
  10, 'e o projeto continua com 10'
);
select is(
  (select resultado from public.renomear_tag((select id from public.tags where nome = 'tag 2'), 'tag 1', true)),
  'juntada', 'juntar duas tags funciona em projeto que já tem 10 (RN-19)'
);
select is(
  (select array_agg(t.nome order by t.nome) from public.projeto_tags pt
   join public.projetos p on p.id = pt.projeto_id join public.tags t on t.id = pt.tag_id where p.nome = 'Projeto cheio'),
  array['tag 1', 'tag 10', 'tag 11', 'tag 3', 'tag 4', 'tag 5', 'tag 6', 'tag 7', 'tag 8', 'tag 9'],
  'e o projeto fica com a tag de destino no lugar da antiga'
);

-- Stacks (RN-15)
select throws_ok(
  $$insert into public.projeto_stacks (projeto_id, stack_id)
    select p.id, s.id from public.projetos p, public.stacks s where p.nome = 'Projeto cheio'$$,
  '23514', null, '21 stacks num comando só são recusadas'
);
select lives_ok(
  $$insert into public.projeto_stacks (projeto_id, stack_id)
    select p.id, s.id from public.projetos p, public.stacks s where p.nome = 'Projeto cheio' and s.nome <> 'stack 21'$$,
  '20 stacks são aceitas'
);
select throws_ok(
  $$insert into public.projeto_stacks (projeto_id, stack_id)
    select p.id, s.id from public.projetos p, public.stacks s where p.nome = 'Projeto cheio' and s.nome = 'stack 21'$$,
  '23514', null, 'a 21ª stack sozinha é recusada'
);

-- Prazo (RF-31), em projetos e tarefas
select throws_ok(
  $$update public.projetos set prazo = '5000-01-01' where nome = 'Projeto cheio'$$,
  '23514', null, 'prazo de projeto em 5000 é recusado'
);
select throws_ok(
  $$update public.projetos set prazo = '1999-12-31' where nome = 'Projeto cheio'$$,
  '23514', null, 'prazo de projeto antes de 2000 é recusado'
);
select lives_ok(
  $$update public.projetos set prazo = '2000-01-01' where nome = 'Projeto cheio'$$,
  'o primeiro dia da faixa é aceito'
);
select lives_ok(
  $$update public.projetos set prazo = '2100-12-31' where nome = 'Projeto cheio'$$,
  'o último dia da faixa é aceito'
);
select lives_ok(
  $$update public.projetos set prazo = null where nome = 'Projeto cheio'$$,
  'projeto sem prazo continua aceito'
);

insert into public.atualizacoes (projeto_id, titulo, descricao)
select p.id, 'Tarefa', 'x' from public.projetos p where p.nome = 'Projeto cheio';

select throws_ok(
  $$update public.atualizacoes set prazo = '2101-01-01' where titulo = 'Tarefa'$$,
  '23514', null, 'prazo de tarefa depois de 2100 é recusado'
);
select throws_ok(
  $$update public.atualizacoes set prazo = 'infinity' where titulo = 'Tarefa'$$,
  '23514', null, 'prazo infinito é recusado'
);
select lives_ok(
  $$update public.atualizacoes set prazo = '2100-12-31' where titulo = 'Tarefa'$$,
  'o último dia da faixa é aceito na tarefa'
);

select * from finish();
rollback;
