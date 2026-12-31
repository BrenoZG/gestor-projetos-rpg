-- Fase 3 (Limpeza, ADR-0012): nada do jogo sobra no banco, e apagar a conta
-- leva junto os projetos e as tarefas dela.
begin;
select plan(5);

select hasnt_table('public', 'personagem', 'a tabela personagem saiu');
select hasnt_table('public', 'eventos_xp', 'a tabela eventos_xp saiu');
select is(
  (select array_agg(p.proname::text order by p.proname) from pg_proc p
   where p.pronamespace = 'public'::regnamespace and p.prosrc ~ '(personagem|eventos_xp|trilha_do_tipo)'),
  null,
  'nenhuma função do schema public cita o jogo'
);

insert into auth.users (id, email) values ('00000000-0000-4000-8000-00000000000a', 'a@exemplo.com');
insert into public.projetos (id, user_id, nome, descricao, tipo)
values ('10000000-0000-4000-8000-00000000000a', '00000000-0000-4000-8000-00000000000a', 'Projeto', 'x', 'geral');
insert into public.atualizacoes (user_id, projeto_id, titulo, descricao)
values ('00000000-0000-4000-8000-00000000000a', '10000000-0000-4000-8000-00000000000a', 'Tarefa', 'x');

-- Pela API de Auth isto falhava com "permission denied for table eventos_xp": o papel
-- dela não pode ser assumido aqui, então o teste acima garante que a causa (o trigger) saiu.
select lives_ok(
  $$ delete from auth.users where id = '00000000-0000-4000-8000-00000000000a' $$,
  'apagar a conta não esbarra em trigger nenhum'
);
select is(
  (select count(*) from public.projetos where user_id = '00000000-0000-4000-8000-00000000000a')
    + (select count(*) from public.atualizacoes where user_id = '00000000-0000-4000-8000-00000000000a'),
  0::bigint,
  'os projetos e as tarefas do usuário apagado saem junto'
);

select * from finish();
rollback;
