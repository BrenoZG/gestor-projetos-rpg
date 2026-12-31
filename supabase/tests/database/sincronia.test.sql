-- Testes da Fase 2 do Painel v2 (pgTAP): chave de sincronia e receber_sincronia
-- (ADR-0013; RF-35, RF-36, RF-40). A e B são usuários fictícios; as chaves de teste
-- são sequências fixas sem valor real (o repositório é público).
begin;
select plan(34);

insert into auth.users (id) values
  ('00000000-0000-4000-8000-00000000000a'),
  ('00000000-0000-4000-8000-00000000000b');

insert into public.chaves_sincronia (id, user_id, hash) values
  ('00000000-0000-4000-8000-0000000000ca', '00000000-0000-4000-8000-00000000000a',
   encode(sha256(convert_to('pts_' || repeat('a', 43), 'UTF8')), 'hex')),
  ('00000000-0000-4000-8000-0000000000cb', '00000000-0000-4000-8000-00000000000b',
   encode(sha256(convert_to('pts_' || repeat('b', 43), 'UTF8')), 'hex'));

create temporary table lote_a as select jsonb_build_object(
  'projetos', jsonb_build_array(jsonb_build_object(
    'pasta', 'Content Creator', 'mapa_atualizado', '2026-12-04',
    'agora', jsonb_build_array('Episódio 6 em edição'), 'proximos', jsonb_build_array('Revisar'),
    'pendencias', jsonb_build_array('Aprovar roteiro'), 'branch', 'main',
    'prs', jsonb_build_array(jsonb_build_object('numero', 7, 'titulo', 'feat: vinheta')),
    'ci', 'ok')),
  'agentes', jsonb_build_array(jsonb_build_object(
    'nome', 'verificador', 'descricao', 'Confere o pronto', 'modelo', 'sonnet', 'esforco', 'medium')),
  'sessoes', jsonb_build_array(jsonb_build_object(
    'sessao', '1f2e3d4c-0000-4000-8000-000000000001', 'pasta', 'Content Creator',
    'inicio', '2026-11-10T13:00:00Z', 'fim', '2026-11-10T13:10:00Z', 'duracao_s', 600,
    'custo_usd', 1, 'modelos', jsonb_build_array('claude-sonnet-5-5'), 'concluiu', true)),
  'registros', jsonb_build_array(jsonb_build_object(
    'pasta', 'Content Creator', 'tipo', 'decisao', 'data', '2026-12-04',
    'texto', '2026-12-04 | roteiro | ep. 6 sem vinheta | com vinheta (atrasa) | dono | planos/ep6.md'))
) as lote;
grant select on lote_a to anon;

-- Estrutura e privilégios
select ok(
  (select bool_and(relrowsecurity) from pg_class where oid in (
    'public.chaves_sincronia'::regclass, 'public.sinc_envios'::regclass, 'public.sinc_projetos'::regclass,
    'public.sinc_sessoes'::regclass, 'public.sinc_agentes'::regclass, 'public.sinc_registros'::regclass)),
  'RLS está habilitado nas seis tabelas da sincronia'
);
select ok(
  not has_table_privilege('anon', 'public.chaves_sincronia', 'select, insert, update, delete')
  and not has_table_privilege('anon', 'public.sinc_envios', 'select, insert, update, delete')
  and not has_table_privilege('anon', 'public.sinc_projetos', 'select, insert, update, delete')
  and not has_table_privilege('anon', 'public.sinc_sessoes', 'select, insert, update, delete')
  and not has_table_privilege('anon', 'public.sinc_agentes', 'select, insert, update, delete')
  and not has_table_privilege('anon', 'public.sinc_registros', 'select, insert, update, delete'),
  'anon não toca em nenhuma tabela da sincronia'
);
select ok(
  not has_column_privilege('authenticated', 'public.chaves_sincronia', 'hash', 'select')
  and not has_table_privilege('authenticated', 'public.chaves_sincronia', 'insert, update, delete')
  and not has_table_privilege('authenticated', 'public.sinc_envios', 'select')
  and not has_table_privilege('authenticated', 'public.sinc_projetos', 'insert, update, delete'),
  'o hash da chave não é legível e o dono só lê as fotografias'
);
select ok(
  has_function_privilege('anon', 'public.receber_sincronia(text, jsonb)', 'execute')
  and not has_function_privilege('authenticated', 'public.receber_sincronia(text, jsonb)', 'execute'),
  'só anon executa receber_sincronia'
);
select ok(
  not has_function_privilege('anon', 'public.registrar_chave_sincronia(text)', 'execute')
  and not has_function_privilege('anon', 'public.revogar_chave_sincronia()', 'execute'),
  'anon não gera nem revoga chave'
);

-- O PC, sem sessão (papel anon).
set local role anon;

select is(public.receber_sincronia('pts_' || repeat('z', 43), (select lote from lote_a)),
  'nao-autorizado', 'chave inexistente é recusada');
select is(public.receber_sincronia('qualquer coisa', (select lote from lote_a)),
  'nao-autorizado', 'chave fora do formato é recusada');
select is(public.receber_sincronia('pts_' || repeat('a', 43), (select lote from lote_a)),
  'ok', 'lote válido com a chave de A é aceito');
select is(public.receber_sincronia('pts_' || repeat('a', 43), (select lote from lote_a)),
  'ok', 'o mesmo lote enviado de novo é aceito');
select is(public.receber_sincronia('pts_' || repeat('a', 43), '{"outra": []}'),
  'lote-invalido', 'chave desconhecida no lote é recusada');
select is(public.receber_sincronia('pts_' || repeat('a', 43),
  '{"sessoes": [{"sessao": "x", "pasta": "P", "inicio": "ontem", "fim": "hoje", "duracao_s": 1}]}'),
  'lote-invalido', 'tipo errado num campo é recusado sem erro exposto');
select is(public.receber_sincronia('pts_' || repeat('a', 43),
  jsonb_build_object('registros', jsonb_build_array(jsonb_build_object(
    'pasta', 'P', 'tipo', 'decisao', 'data', '2026-12-04', 'texto', repeat('x', 270000))))),
  'lote-grande', 'lote acima de 256 KB é recusado');

reset role;

-- Estado depois de dois envios iguais (idempotência, RF-36).
select is((select count(*)::int from public.sinc_projetos where user_id = '00000000-0000-4000-8000-00000000000a'),
  1, 'uma fotografia de projeto por pasta');
select is((select count(*)::int from public.sinc_registros where user_id = '00000000-0000-4000-8000-00000000000a'),
  1, 'a mesma linha de decisão enviada duas vezes fica uma só');
select is((select count(*)::int from public.sinc_sessoes where user_id = '00000000-0000-4000-8000-00000000000a'),
  1, 'a mesma sessão enviada duas vezes fica uma só');
select is(
  (select tipo || '/' || fase from public.projetos
   where user_id = '00000000-0000-4000-8000-00000000000a' and nome = 'Content Creator'),
  'geral/desenvolvimento', 'pasta sem projeto cria um projeto Geral em Desenvolvimento');
select ok(
  (select s.projeto_id = p.id from public.sinc_projetos s join public.projetos p on p.nome = 'Content Creator'
   where s.user_id = '00000000-0000-4000-8000-00000000000a'),
  'a fotografia fica ligada ao projeto criado');
select ok(
  (select ultimo_uso_em is not null from public.chaves_sincronia where id = '00000000-0000-4000-8000-0000000000ca'),
  'o último uso da chave é registrado');

-- Campos do dono nunca são sobrescritos (D11).
update public.projetos set prioridade = 'alta', fase = 'em_producao'
where user_id = '00000000-0000-4000-8000-00000000000a' and nome = 'Content Creator';
set local role anon;
select is(public.receber_sincronia('pts_' || repeat('a', 43), (select lote from lote_a)), 'ok', 'reenvio aceito');
reset role;
select is(
  (select prioridade || '/' || fase from public.projetos
   where user_id = '00000000-0000-4000-8000-00000000000a' and nome = 'Content Creator'),
  'alta/em_producao', 'prioridade e fase do dono continuam depois da sincronia');
select is((select count(*)::int from public.projetos where user_id = '00000000-0000-4000-8000-00000000000a'),
  1, 'reenvio não duplica o projeto');

-- Fotografia: parte ausente não muda; lista vazia esvazia; o projeto do dono fica.
set local role anon;
select is(public.receber_sincronia('pts_' || repeat('a', 43), '{"projetos": []}'), 'ok', 'lote só com projetos vazio');
reset role;
select is((select count(*)::int from public.sinc_projetos where user_id = '00000000-0000-4000-8000-00000000000a'),
  0, 'projeto que sumiu do PC sai da fotografia');
select is((select count(*)::int from public.sinc_agentes where user_id = '00000000-0000-4000-8000-00000000000a'),
  1, 'parte ausente do lote (agentes) não muda');
select is((select count(*)::int from public.projetos where user_id = '00000000-0000-4000-8000-00000000000a'),
  1, 'a sincronia nunca apaga um projeto');

-- Linhas do mesmo dia num lote só: `ordem` devolve a do fim do arquivo primeiro (RF-40).
create temporary table lote_ordem as select jsonb_build_object('registros', (
  select jsonb_agg(jsonb_build_object('pasta', 'Ordem', 'tipo', 'historico', 'data', '2026-12-05',
    'texto', '2026-12-05 | linha ' || n) order by n)
  from generate_series(1, 5) as n)) as lote;
grant select on lote_ordem to anon;
set local role anon;
select is(public.receber_sincronia('pts_' || repeat('a', 43), (select lote from lote_ordem)), 'ok',
  'lote com cinco linhas do mesmo dia é aceito');
reset role;
select is(
  (select array_agg(right(texto, 1) order by data desc, ordem desc) from public.sinc_registros
   where user_id = '00000000-0000-4000-8000-00000000000a' and pasta = 'Ordem'),
  array['5', '4', '3', '2', '1'], 'no mesmo dia, a última linha do arquivo vem primeiro');

-- Limite de 30 envios por hora (a chave de B já tem 30 no relógio).
insert into public.sinc_envios (chave_id)
select '00000000-0000-4000-8000-0000000000cb' from generate_series(1, 30);
set local role anon;
select is(public.receber_sincronia('pts_' || repeat('b', 43), (select lote from lote_a)),
  'excesso', 'o 31º envio na hora é recusado');
reset role;
select is((select count(*)::int from public.sinc_agentes where user_id = '00000000-0000-4000-8000-00000000000b'),
  0, 'envio recusado por excesso não grava nada');

-- A logado: vê só o que é dele, troca a chave e exporta sem o hash.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);
select is((select count(*)::int from public.chaves_sincronia), 1, 'A enxerga só a própria chave');
select public.registrar_chave_sincronia(encode(sha256(convert_to('pts_' || repeat('c', 43), 'UTF8')), 'hex'));
select is(
  (select count(*)::int from public.chaves_sincronia where revogada_em is null), 1,
  'gerar uma chave nova deixa só uma ativa');
select ok(
  (select exportar_dados() ? 'sinc_registros' and not exportar_dados() ? 'chaves_sincronia'),
  'o export traz as fotografias e nunca a chave');
select is(
  (select array_agg(right(r.linha ->> 'texto', 1) order by r.posicao)
   from jsonb_array_elements(exportar_dados() -> 'sinc_registros') with ordinality as r(linha, posicao)
   where r.linha ->> 'pasta' = 'Ordem'),
  array['1', '2', '3', '4', '5'], 'o export lista as linhas do mesmo dia na ordem do arquivo');
reset role;

set local role anon;
select is(public.receber_sincronia('pts_' || repeat('a', 43), (select lote from lote_a)),
  'nao-autorizado', 'a chave antiga, revogada, é recusada');
reset role;

select * from finish();
rollback;
