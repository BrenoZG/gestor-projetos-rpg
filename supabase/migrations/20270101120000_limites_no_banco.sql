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
--   (renomear_tag pode ficar: o resultado é o mesmo da versão anterior.)

alter table public.projetos
  add constraint projetos_prazo_faixa check (prazo between '2000-01-01' and '2100-12-31');
alter table public.atualizacoes
  add constraint atualizacoes_prazo_faixa check (prazo between '2000-01-01' and '2100-12-31');

-- Serve às tabelas de ligação com `projeto_id`; o limite vem no argumento do
-- trigger. Roda uma vez por comando. A trava por projeto serializa duas
-- gravações simultâneas, que de outro modo contariam 9 cada uma e dariam 11.
-- Vale em READ COMMITTED, o isolamento que a API usa.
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

-- Juntar tags (RN-19) ligava a tag de destino antes de desligar a antiga: um
-- projeto com 10 tags passava por 11 e o trigger acima recusaria a junção.
-- É a função de 20261030224621_renomear_tags.sql com só essa parte trocada;
-- `create or replace` mantém os privilégios já concedidos.
create or replace function public.renomear_tag(p_id uuid, p_nome text, p_juntar boolean)
returns table (resultado text, projetos integer, destino text)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_nome text := coalesce(btrim(p_nome), '');
  v_projetos integer;
  v_destino_id uuid;
  v_destino_nome text;
begin
  perform 1 from public.tags t
  where t.id = p_id and t.user_id = (select auth.uid())
  for update;
  if not found then
    raise exception 'Tag não encontrada' using errcode = 'P0002';
  end if;

  select count(*)::integer into v_projetos from public.projeto_tags pt where pt.tag_id = p_id;

  select t.id, t.nome into v_destino_id, v_destino_nome
  from public.tags t
  where t.user_id = (select auth.uid())
    and t.nome_normalizado = lower(v_nome)
    and t.id <> p_id
  for update;

  if v_destino_id is null then
    update public.tags t set nome = v_nome where t.id = p_id;
    return query select 'renomeada'::text, v_projetos, v_nome;
    return;
  end if;

  if not coalesce(p_juntar, false) then
    return query select 'conflito'::text, v_projetos, v_destino_nome;
    return;
  end if;

  -- Num comando só: o limite de tags é contado depois da troca, não no meio dela.
  with desligadas as (
    delete from public.projeto_tags pt where pt.tag_id = p_id returning pt.projeto_id
  )
  insert into public.projeto_tags (projeto_id, tag_id)
  select d.projeto_id, v_destino_id from desligadas d
  on conflict do nothing;
  update public.tags t set nome = v_nome where t.id = v_destino_id;
  delete from public.tags t where t.id = p_id;
  return query select 'juntada'::text, v_projetos, v_nome;
end;
$$;
