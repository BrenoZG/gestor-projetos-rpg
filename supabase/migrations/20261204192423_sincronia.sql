-- Painel v2, Fase 2 (Sincronia): chave pessoal e fotografias enviadas pelo PC
-- (ADR-0013; docs/requisitos.md RF-35..40). Só expande (operacao.md §4): tabelas
-- e funções novas, que a 2.0 no ar não usa; exportar_dados() ganha as fotografias.
--
-- Reversão (à mão, por migration nova):
--   drop function public.receber_sincronia(text, jsonb);
--   drop function public.registrar_chave_sincronia(text), public.revogar_chave_sincronia();
--   drop table public.sinc_registros, public.sinc_agentes, public.sinc_sessoes,
--     public.sinc_projetos, public.sinc_envios, public.chaves_sincronia;
--   recriar public.exportar_dados() de 20261201120000_painel_v2_gestao.sql.

-- Chave de sincronia (RF-35): só o SHA-256 em hexadecimal; no máximo uma ativa por usuário.
create table public.chaves_sincronia (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  hash text not null
    constraint chaves_sincronia_hash_formato check (hash ~ '^[0-9a-f]{64}$'),
  criada_em timestamptz not null default now(),
  ultimo_uso_em timestamptz,
  revogada_em timestamptz,
  constraint chaves_sincronia_hash_unico unique (hash)
);

create unique index chaves_sincronia_uma_ativa
  on public.chaves_sincronia (user_id) where revogada_em is null;

comment on table public.chaves_sincronia is 'Chave pessoal de sincronia (ADR-0013). O hash nunca é concedido a nenhum papel; gravação só pelas funções.';

alter table public.chaves_sincronia enable row level security;
create policy "chaves_sincronia: dono lê"
  on public.chaves_sincronia for select to authenticated
  using ((select auth.uid()) = user_id);
revoke all on table public.chaves_sincronia from anon, authenticated;
grant select (id, criada_em, ultimo_uso_em, revogada_em) on table public.chaves_sincronia to authenticated;

-- Envios recebidos: base do limite de 30 por hora. Interna: ninguém lê pela Data API.
create table public.sinc_envios (
  id bigint generated always as identity primary key,
  chave_id uuid not null references public.chaves_sincronia on delete cascade,
  recebido_em timestamptz not null default now()
);
create index sinc_envios_por_chave on public.sinc_envios (chave_id, recebido_em);
alter table public.sinc_envios enable row level security;
revoke all on table public.sinc_envios from anon, authenticated;

-- Fotografia de cada projeto do PC (RF-36): uma linha por pasta.
create table public.sinc_projetos (
  user_id uuid not null references auth.users on delete cascade,
  pasta text not null
    constraint sinc_projetos_pasta_tamanho check (char_length(pasta) between 1 and 120),
  projeto_id uuid references public.projetos on delete set null,
  mapa_atualizado date,
  agora text[] not null default '{}'
    constraint sinc_projetos_agora_tamanho check (cardinality(agora) <= 30 and char_length(array_to_string(agora, '')) <= 15000),
  proximos text[] not null default '{}'
    constraint sinc_projetos_proximos_tamanho check (cardinality(proximos) <= 30 and char_length(array_to_string(proximos, '')) <= 15000),
  pendencias text[] not null default '{}'
    constraint sinc_projetos_pendencias_tamanho check (cardinality(pendencias) <= 30 and char_length(array_to_string(pendencias, '')) <= 15000),
  branch text
    constraint sinc_projetos_branch_tamanho check (char_length(branch) <= 200),
  prs jsonb not null default '[]'
    constraint sinc_projetos_prs_formato check (jsonb_typeof(prs) = 'array' and jsonb_array_length(prs) <= 30),
  ci text
    constraint sinc_projetos_ci_tamanho check (char_length(ci) <= 200),
  sincronizado_em timestamptz not null default now(),
  primary key (user_id, pasta)
);
create index sinc_projetos_por_projeto on public.sinc_projetos (projeto_id);

-- Sessões do Claude Code (RF-36, RF-39): sem nenhum texto de mensagem.
create table public.sinc_sessoes (
  user_id uuid not null references auth.users on delete cascade,
  sessao text not null
    constraint sinc_sessoes_sessao_formato check (sessao ~ '^[A-Za-z0-9-]{1,100}$'),
  pasta text not null
    constraint sinc_sessoes_pasta_tamanho check (char_length(pasta) between 1 and 120),
  inicio timestamptz not null,
  fim timestamptz not null,
  duracao_s integer not null
    constraint sinc_sessoes_duracao_faixa check (duracao_s between 0 and 2678400),
  custo_usd numeric(10, 4)
    constraint sinc_sessoes_custo_faixa check (custo_usd between 0 and 100000),
  modelos text[] not null default '{}'
    constraint sinc_sessoes_modelos_tamanho check (cardinality(modelos) <= 10 and char_length(array_to_string(modelos, '')) <= 400),
  concluiu boolean not null default false,
  sincronizado_em timestamptz not null default now(),
  constraint sinc_sessoes_ordem check (fim >= inicio),
  primary key (user_id, sessao)
);
create index sinc_sessoes_por_inicio on public.sinc_sessoes (user_id, inicio);

-- Agentes (RF-39).
create table public.sinc_agentes (
  user_id uuid not null references auth.users on delete cascade,
  nome text not null
    constraint sinc_agentes_nome_tamanho check (char_length(nome) between 1 and 80),
  descricao text not null default ''
    constraint sinc_agentes_descricao_tamanho check (char_length(descricao) <= 1000),
  modelo text
    constraint sinc_agentes_modelo_tamanho check (char_length(modelo) <= 40),
  esforco text
    constraint sinc_agentes_esforco_tamanho check (char_length(esforco) <= 20),
  sincronizado_em timestamptz not null default now(),
  primary key (user_id, nome)
);

-- Linhas de decisoes.md e historico.md (RF-40, C9): uma por hash, nunca apagadas pela sincronia.
create table public.sinc_registros (
  user_id uuid not null references auth.users on delete cascade,
  hash text not null
    constraint sinc_registros_hash_formato check (hash ~ '^[0-9a-f]{64}$'),
  pasta text not null
    constraint sinc_registros_pasta_tamanho check (char_length(pasta) between 1 and 120),
  tipo text not null
    constraint sinc_registros_tipo_valido check (tipo in ('decisao', 'historico')),
  data date not null,
  texto text not null
    constraint sinc_registros_texto_tamanho check (char_length(texto) between 1 and 4000),
  recebido_em timestamptz not null default now(),
  primary key (user_id, hash)
);
create index sinc_registros_por_pasta on public.sinc_registros (user_id, pasta, data desc);

-- Leitura: só o dono, pela sessão. Escrita: só receber_sincronia().
alter table public.sinc_projetos enable row level security;
alter table public.sinc_sessoes enable row level security;
alter table public.sinc_agentes enable row level security;
alter table public.sinc_registros enable row level security;
create policy "sinc_projetos: dono lê" on public.sinc_projetos for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "sinc_sessoes: dono lê" on public.sinc_sessoes for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "sinc_agentes: dono lê" on public.sinc_agentes for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "sinc_registros: dono lê" on public.sinc_registros for select to authenticated
  using ((select auth.uid()) = user_id);
revoke all on table public.sinc_projetos, public.sinc_sessoes, public.sinc_agentes, public.sinc_registros
  from anon, authenticated;
grant select on table public.sinc_projetos, public.sinc_sessoes, public.sinc_agentes, public.sinc_registros
  to authenticated;

-- Gerar a chave (RF-35): o app sorteia a chave e manda só o hash; a anterior é revogada.
create function public.registrar_chave_sincronia(p_hash text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_usuario uuid := (select auth.uid());
begin
  if v_usuario is null then
    raise exception 'sem sessão' using errcode = '42501';
  end if;
  update public.chaves_sincronia set revogada_em = now()
  where user_id = v_usuario and revogada_em is null;
  insert into public.chaves_sincronia (user_id, hash) values (v_usuario, p_hash);
end;
$$;

create function public.revogar_chave_sincronia()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_usuario uuid := (select auth.uid());
begin
  if v_usuario is null then
    raise exception 'sem sessão' using errcode = '42501';
  end if;
  update public.chaves_sincronia set revogada_em = now()
  where user_id = v_usuario and revogada_em is null;
end;
$$;

revoke execute on function public.registrar_chave_sincronia(text), public.revogar_chave_sincronia()
  from public, anon;
grant execute on function public.registrar_chave_sincronia(text), public.revogar_chave_sincronia()
  to authenticated;

-- Receber um lote (RF-36, RF-40). SECURITY DEFINER sem auth.uid(): quem autentica é a
-- chave (ADR-0013). A Data API é pública, então tamanho, formato e limite são
-- conferidos aqui também, e não só na rota. Respostas: ok, nao-autorizado, excesso,
-- lote-grande, lote-invalido. Chave ausente do lote = aquela parte não muda.
create function public.receber_sincronia(p_chave text, p_lote jsonb)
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
      from jsonb_to_recordset(p_lote -> 'registros') as x(pasta text, tipo text, data date, texto text)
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

revoke execute on function public.receber_sincronia(text, jsonb) from public, authenticated;
grant execute on function public.receber_sincronia(text, jsonb) to anon;

-- Export (RF-14) com as fotografias; a chave de sincronia nunca entra.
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
      select jsonb_agg(to_jsonb(sr) - 'user_id' order by sr.data, sr.recebido_em, sr.hash)
      from public.sinc_registros sr
      where sr.user_id = (select auth.uid())
    ), '[]'::jsonb)
  );
$$;
