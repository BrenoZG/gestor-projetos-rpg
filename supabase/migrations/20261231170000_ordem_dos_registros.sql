-- Ordem dos registros da sincronia (RF-40): as linhas de um lote recebem a mesma
-- `recebido_em`, e as do mesmo dia apareciam em ordem arbitrária no detalhe do
-- Projeto. `ordem` guarda a posição de chegada, que é a ordem do arquivo no PC.
--
-- Só expande (operacao.md §4): a 2.2 no ar não lê a coluna, e o banco a preenche.
-- As duas funções são as de 20261204192423_sincronia.sql com uma mudança cada:
-- `receber_sincronia` grava os registros na ordem do lote (with ordinality) e
-- `exportar_dados` lista os registros por `ordem` (versao_formato 4 do arquivo).
-- `create or replace` mantém os privilégios já concedidos.
--
-- Reversão (à mão, por migration nova, depois de voltar o app):
--   recriar as duas funções de 20261204192423_sincronia.sql;
--   alter table public.sinc_registros drop column ordem;

alter table public.sinc_registros add column ordem bigint;

-- Linhas antigas: por chegada; dentro do mesmo lote, a melhor pista é a posição física.
update public.sinc_registros r
set ordem = n.ordem
from (
  select user_id, hash, row_number() over (order by recebido_em, ctid) as ordem
  from public.sinc_registros
) as n
where n.user_id = r.user_id and n.hash = r.hash;

alter table public.sinc_registros
  alter column ordem set not null,
  alter column ordem add generated always as identity;

select setval(
  pg_get_serial_sequence('public.sinc_registros', 'ordem'),
  (select coalesce(max(ordem), 0) + 1 from public.sinc_registros),
  false
);

comment on column public.sinc_registros.ordem is 'Posição de chegada: desempata as linhas do mesmo dia. Tem buracos (reenvio repetido consome número).';

create or replace function public.receber_sincronia(p_chave text, p_lote jsonb)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_chave uuid;
  v_usuario uuid;
  v_projeto record;
  v_projeto_id uuid;
begin
  if p_chave is null or p_chave !~ '^pts_[A-Za-z0-9_-]{43}$' then
    return 'nao-autorizado';
  end if;

  select c.id, c.user_id into v_chave, v_usuario
  from public.chaves_sincronia c
  where c.hash = encode(sha256(convert_to(p_chave, 'UTF8')), 'hex')
    and c.revogada_em is null;
  if v_chave is null then
    return 'nao-autorizado';
  end if;

  -- Limite por chave, contado antes de olhar o lote (lote inválido também conta).
  perform pg_advisory_xact_lock(hashtextextended('sincronia:' || v_chave::text, 0));
  delete from public.sinc_envios where recebido_em < now() - interval '1 day';
  if (select count(*) from public.sinc_envios
      where chave_id = v_chave and recebido_em > now() - interval '1 hour') >= 30 then
    return 'excesso';
  end if;
  insert into public.sinc_envios (chave_id) values (v_chave);

  if p_lote is null or octet_length(p_lote::text) > 262144 then
    return 'lote-grande';
  end if;
  if jsonb_typeof(p_lote) <> 'object'
    or exists (select 1 from jsonb_object_keys(p_lote) k
               where k not in ('projetos', 'sessoes', 'agentes', 'registros'))
    or exists (select 1 from jsonb_each(p_lote) e where jsonb_typeof(e.value) <> 'array')
    or jsonb_array_length(coalesce(p_lote -> 'projetos', '[]')) > 50
    or jsonb_array_length(coalesce(p_lote -> 'agentes', '[]')) > 50
    or jsonb_array_length(coalesce(p_lote -> 'sessoes', '[]')) > 2000
    or jsonb_array_length(coalesce(p_lote -> 'registros', '[]')) > 5000 then
    return 'lote-invalido';
  end if;

  -- Gravação num bloco próprio: erro de tipo ou CHECK desfaz só as fotografias,
  -- e o envio continua contado no limite.
  begin
    if p_lote ? 'projetos' then
      for v_projeto in
        select * from jsonb_to_recordset(p_lote -> 'projetos') as x(
          pasta text, mapa_atualizado date, agora text[], proximos text[], pendencias text[],
          branch text, prs jsonb, ci text)
      loop
        -- Ligação: a já existente, senão um projeto de mesmo nome, senão um novo (D11).
        v_projeto_id := null;
        select s.projeto_id into v_projeto_id
        from public.sinc_projetos s
        where s.user_id = v_usuario and s.pasta = v_projeto.pasta;
        if v_projeto_id is null then
          select p.id into v_projeto_id
          from public.projetos p
          where p.user_id = v_usuario and p.nome_normalizado = lower(btrim(v_projeto.pasta));
        end if;
        if v_projeto_id is null and char_length(btrim(v_projeto.pasta)) between 3 and 80 then
          insert into public.projetos (user_id, nome, descricao, tipo, fase)
          values (v_usuario, btrim(v_projeto.pasta), 'Pasta sincronizada do PC.', 'geral', 'desenvolvimento')
          returning id into v_projeto_id;
        end if;

        insert into public.sinc_projetos as s (
          user_id, pasta, projeto_id, mapa_atualizado, agora, proximos, pendencias, branch, prs, ci, sincronizado_em)
        values (
          v_usuario, v_projeto.pasta, v_projeto_id, v_projeto.mapa_atualizado,
          coalesce(v_projeto.agora, '{}'), coalesce(v_projeto.proximos, '{}'),
          coalesce(v_projeto.pendencias, '{}'), v_projeto.branch,
          coalesce(v_projeto.prs, '[]'), v_projeto.ci, now())
        on conflict (user_id, pasta) do update set
          projeto_id = excluded.projeto_id, mapa_atualizado = excluded.mapa_atualizado,
          agora = excluded.agora, proximos = excluded.proximos, pendencias = excluded.pendencias,
          branch = excluded.branch, prs = excluded.prs, ci = excluded.ci,
          sincronizado_em = excluded.sincronizado_em;
      end loop;

      delete from public.sinc_projetos s
      where s.user_id = v_usuario
        and s.pasta not in (select x.pasta from jsonb_to_recordset(p_lote -> 'projetos') as x(pasta text));
    end if;

    if p_lote ? 'agentes' then
      insert into public.sinc_agentes as a (user_id, nome, descricao, modelo, esforco, sincronizado_em)
      select v_usuario, x.nome, coalesce(x.descricao, ''), x.modelo, x.esforco, now()
      from jsonb_to_recordset(p_lote -> 'agentes') as x(nome text, descricao text, modelo text, esforco text)
      on conflict (user_id, nome) do update set
        descricao = excluded.descricao, modelo = excluded.modelo,
        esforco = excluded.esforco, sincronizado_em = excluded.sincronizado_em;

      delete from public.sinc_agentes a
      where a.user_id = v_usuario
        and a.nome not in (select x.nome from jsonb_to_recordset(p_lote -> 'agentes') as x(nome text));
    end if;

    if p_lote ? 'sessoes' then
      insert into public.sinc_sessoes as s (
        user_id, sessao, pasta, inicio, fim, duracao_s, custo_usd, modelos, concluiu, sincronizado_em)
      select v_usuario, x.sessao, x.pasta, x.inicio, x.fim, x.duracao_s, x.custo_usd,
        coalesce(x.modelos, '{}'), coalesce(x.concluiu, false), now()
      from jsonb_to_recordset(p_lote -> 'sessoes') as x(
        sessao text, pasta text, inicio timestamptz, fim timestamptz, duracao_s integer,
        custo_usd numeric, modelos text[], concluiu boolean)
      on conflict (user_id, sessao) do update set
        pasta = excluded.pasta, inicio = excluded.inicio, fim = excluded.fim,
        duracao_s = excluded.duracao_s, custo_usd = excluded.custo_usd, modelos = excluded.modelos,
        concluiu = excluded.concluiu, sincronizado_em = excluded.sincronizado_em;
    end if;

    if p_lote ? 'registros' then
      insert into public.sinc_registros (user_id, hash, pasta, tipo, data, texto)
      select v_usuario,
        encode(sha256(convert_to(x.pasta || E'\n' || x.tipo || E'\n' || x.texto, 'UTF8')), 'hex'),
        x.pasta, x.tipo, x.data, x.texto
      from rows from (
        jsonb_to_recordset(p_lote -> 'registros') as (pasta text, tipo text, data date, texto text)
      ) with ordinality as x(pasta, tipo, data, texto, posicao)
      order by x.posicao
      on conflict (user_id, hash) do nothing;
    end if;
  exception
    when data_exception or integrity_constraint_violation then
      return 'lote-invalido';
  end;

  update public.chaves_sincronia set ultimo_uso_em = now() where id = v_chave;
  return 'ok';
end;
$$;

create or replace function public.exportar_dados()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  with projetos_do_usuario as (
    select p.id from public.projetos p where p.user_id = (select auth.uid())
  )
  select jsonb_build_object(
    'personagem', (
      select to_jsonb(pe) - 'user_id'
      from public.personagem pe
      where pe.user_id = (select auth.uid())
    ),
    'clientes', coalesce((
      select jsonb_agg(to_jsonb(c) - 'user_id' - 'nome_normalizado' order by c.criado_em, c.id)
      from public.clientes c
      where c.user_id = (select auth.uid())
    ), '[]'::jsonb),
    'projetos', coalesce((
      select jsonb_agg(to_jsonb(p) - 'user_id' - 'nome_normalizado' order by p.criado_em, p.id)
      from public.projetos p
      where p.user_id = (select auth.uid())
    ), '[]'::jsonb),
    'stacks', coalesce((
      select jsonb_agg(to_jsonb(s) - 'user_id' - 'nome_normalizado' order by s.criado_em, s.id)
      from public.stacks s
      where s.user_id = (select auth.uid())
    ), '[]'::jsonb),
    'projeto_stacks', coalesce((
      select jsonb_agg(to_jsonb(ps) order by ps.projeto_id, ps.stack_id)
      from public.projeto_stacks ps
      where ps.projeto_id in (select id from projetos_do_usuario)
    ), '[]'::jsonb),
    'tags', coalesce((
      select jsonb_agg(to_jsonb(t) - 'user_id' - 'nome_normalizado' order by t.criado_em, t.id)
      from public.tags t
      where t.user_id = (select auth.uid())
    ), '[]'::jsonb),
    'projeto_tags', coalesce((
      select jsonb_agg(to_jsonb(pt) order by pt.projeto_id, pt.tag_id)
      from public.projeto_tags pt
      where pt.projeto_id in (select id from projetos_do_usuario)
    ), '[]'::jsonb),
    'projeto_links', coalesce((
      select jsonb_agg(to_jsonb(l) order by l.projeto_id, l.ordem)
      from public.projeto_links l
      where l.projeto_id in (select id from projetos_do_usuario)
    ), '[]'::jsonb),
    'atualizacoes', coalesce((
      select jsonb_agg(to_jsonb(a) - 'user_id' order by a.criado_em, a.id)
      from public.atualizacoes a
      where a.user_id = (select auth.uid())
    ), '[]'::jsonb),
    'eventos_xp', coalesce((
      select jsonb_agg(to_jsonb(e) - 'user_id' order by e.criado_em, e.id)
      from public.eventos_xp e
      where e.user_id = (select auth.uid())
    ), '[]'::jsonb),
    'sinc_projetos', coalesce((
      select jsonb_agg(to_jsonb(sp) - 'user_id' order by sp.pasta)
      from public.sinc_projetos sp
      where sp.user_id = (select auth.uid())
    ), '[]'::jsonb),
    'sinc_sessoes', coalesce((
      select jsonb_agg(to_jsonb(ss) - 'user_id' order by ss.inicio, ss.sessao)
      from public.sinc_sessoes ss
      where ss.user_id = (select auth.uid())
    ), '[]'::jsonb),
    'sinc_agentes', coalesce((
      select jsonb_agg(to_jsonb(sa) - 'user_id' order by sa.nome)
      from public.sinc_agentes sa
      where sa.user_id = (select auth.uid())
    ), '[]'::jsonb),
    'sinc_registros', coalesce((
      select jsonb_agg(to_jsonb(sr) - 'user_id' order by sr.data, sr.ordem)
      from public.sinc_registros sr
      where sr.user_id = (select auth.uid())
    ), '[]'::jsonb)
  );
$$;
