-- Limites que só o app conferia e que a API aceitava sem ele: até 10 tags
-- (RF-24) e 20 stacks (RN-15) por projeto, e prazo entre 2000 e 2100 (RF-31).
-- Achado do teste de ataque de 2026-12-31; só afetava a própria conta.
--
-- O app no ar já respeita os três limites, então a versão anterior segue
-- funcionando com esta migration. Se houver prazo fora da faixa, o CHECK falha
-- aqui e o deploy para antes de publicar o app. Projeto que já passe do limite
-- de tags ou stacks não é alterado: só não recebe mais nenhuma.
--
-- Reversão (à mão, por migration nova):
--   drop trigger projeto_tags_limite on public.projeto_tags;
--   drop trigger projeto_stacks_limite on public.projeto_stacks;
--   drop function public.conferir_limite_por_projeto();
--   alter table public.projetos drop constraint projetos_prazo_faixa;
--   alter table public.atualizacoes drop constraint atualizacoes_prazo_faixa;

alter table public.projetos
  add constraint projetos_prazo_faixa check (prazo between '2000-01-01' and '2100-12-31');
alter table public.atualizacoes
  add constraint atualizacoes_prazo_faixa check (prazo between '2000-01-01' and '2100-12-31');

-- Serve às tabelas de ligação com `projeto_id`; o limite vem no argumento do
-- trigger. Roda uma vez por comando. A trava por projeto serializa duas
-- gravações simultâneas, que de outro modo contariam 9 cada uma e dariam 11.
create function public.conferir_limite_por_projeto()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_limite constant integer := tg_argv[0]::integer;
  v_excedeu boolean;
begin
  -- Em ordem de projeto, para dois comandos não se travarem um ao outro.
  perform pg_advisory_xact_lock(hashtextextended(tg_table_name || ':' || p.projeto_id::text, 0))
  from (select distinct n.projeto_id from novas n order by n.projeto_id) as p;

  execute format(
    'select exists (
       select 1 from public.%I t
       where t.projeto_id in (select n.projeto_id from novas n)
       group by t.projeto_id
       having count(*) > $1
     )',
    tg_table_name
  )
  into v_excedeu
  using v_limite;

  if v_excedeu then
    raise exception 'O projeto aceita até % itens em %', v_limite, tg_table_name using errcode = '23514';
  end if;
  return null;
end;
$$;

comment on function public.conferir_limite_por_projeto() is
  'Trigger: recusa (23514) o comando que deixa um projeto com mais linhas do que o limite do argumento.';

revoke execute on function public.conferir_limite_por_projeto() from public, anon, authenticated;

-- Só INSERT: authenticated não tem UPDATE nas duas tabelas.
create trigger projeto_tags_limite
  after insert on public.projeto_tags
  referencing new table as novas
  for each statement execute function public.conferir_limite_por_projeto('10');
create trigger projeto_stacks_limite
  after insert on public.projeto_stacks
  referencing new table as novas
  for each statement execute function public.conferir_limite_por_projeto('20');

comment on table public.projeto_tags is 'Tags de cada Missão (0 a 10, garantido pelo trigger projeto_tags_limite).';
comment on table public.projeto_stacks is
  'Stacks de cada Missão: máximo de 20 garantido pelo trigger projeto_stacks_limite; mínimo de 1 em dev, só em salvar_missao_v5.';
