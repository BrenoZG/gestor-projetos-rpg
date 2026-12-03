-- Painel v2, Fase 1 (Gestão): clientes, fase de vida, prioridade, prazo e
-- itens fixados em Hoje (ADR-0012; docs/requisitos.md RF-30..34, RN-20..23).
-- Só expande (operacao.md §4): a v1 no ar ignora as colunas novas, e o trigger
-- projetos_a_fase_e_status mantém status e fase coerentes nos dois sentidos, então
-- um rollback do app para a v1 continua funcionando.
--
-- Reversão (à mão, por migration nova):
--   drop function public.salvar_missao_v5(uuid, text, text, text, text, text, text[], text, text, date, uuid, text[], text[], jsonb);
--   drop trigger projetos_a_fase_e_status on public.projetos;
--   drop trigger projetos_cliente_do_dono on public.projetos;
--   drop trigger projetos_limite_fixados on public.projetos;
--   drop trigger atualizacoes_desafixar_ao_concluir on public.atualizacoes;
--   drop trigger atualizacoes_limite_fixados on public.atualizacoes;
--   drop function public.sincronizar_fase_e_status(), public.conferir_cliente_do_projeto(),
--     public.conferir_limite_fixados(), public.desafixar_atualizacao_concluida(),
--     public.registrar_atualizacao_do_cliente();
--   alter table public.atualizacoes drop column prioridade, drop column prazo, drop column fixado_hoje;
--   alter table public.projetos drop column fase, drop column fase_alterada_em, drop column prioridade,
--     drop column prazo, drop column fixado_hoje, drop column cliente_id,
--     drop constraint projetos_tipo_valido, drop constraint projetos_campos_por_tipo;
--   e recriar os dois CHECKs de tipo de 20261030010451_tipos_tags_links.sql;
--   drop table public.clientes;
--   recriar public.exportar_dados() de 20261031230000_exportar_dados.sql.

-- Clientes (D6, RF-32): o mínimo para tocar um trabalho, sem CPF nem endereço (LGPD, minimização).
create table public.clientes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  nome text not null
    constraint clientes_nome_tamanho check (char_length(nome) between 2 and 120 and nome = btrim(nome)),
  nome_normalizado text not null generated always as (lower(btrim(nome))) stored,
  empresa text
    constraint clientes_empresa_tamanho check (empresa is null or (char_length(empresa) between 1 and 120 and empresa = btrim(empresa))),
  contato text
    constraint clientes_contato_tamanho check (contato is null or (char_length(contato) between 3 and 254 and contato = btrim(contato))),
  observacoes text
    constraint clientes_observacoes_tamanho check (observacoes is null or (char_length(observacoes) <= 1000 and btrim(observacoes) <> '')),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  constraint clientes_nome_unico unique (user_id, nome_normalizado)
);

comment on table public.clientes is 'Clientes do dono (RF-32): nome, empresa, um contato e observações. Dado pessoal: nunca em log.';
comment on column public.clientes.contato is 'Um e-mail ou telefone (dado pessoal); a lista mostra mascarado.';

create function public.registrar_atualizacao_do_cliente()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.atualizado_em := now();
  return new;
end;
$$;

create trigger clientes_registrar_atualizacao
  before update on public.clientes
  for each row execute function public.registrar_atualizacao_do_cliente();

alter table public.clientes enable row level security;

create policy "clientes: dono lê"
  on public.clientes for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "clientes: dono cria"
  on public.clientes for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "clientes: dono altera"
  on public.clientes for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "clientes: dono exclui"
  on public.clientes for delete to authenticated
  using ((select auth.uid()) = user_id);

revoke all on table public.clientes from anon, authenticated;
grant select, delete on table public.clientes to authenticated;
grant insert (nome, empresa, contato, observacoes), update (nome, empresa, contato, observacoes)
  on table public.clientes to authenticated;

-- Projetos: fase de vida (D3), tipos novos (D4), prioridade, prazo, fixado (D5) e cliente.
alter table public.projetos
  add column fase text not null default 'ideia'
    constraint projetos_fase_valida check (
      fase in ('ideia', 'desenho', 'desenvolvimento', 'pronto', 'em_producao', 'pausado', 'encerrado')
    ),
  add column fase_alterada_em timestamptz,
  add column prioridade text not null default 'media'
    constraint projetos_prioridade_valida check (prioridade in ('alta', 'media', 'baixa')),
  add column prazo date,
  add column fixado_hoje boolean not null default false,
  add column cliente_id uuid references public.clientes on delete set null,
  drop constraint projetos_tipo_valido,
  add constraint projetos_tipo_valido check (tipo in ('dev', 'geral', 'conteudo', 'servico')),
  drop constraint projetos_campos_por_tipo,
  -- dev segue exigindo a parte técnica (a v1 quebraria no rollback sem ela); os outros tipos não têm nenhuma.
  add constraint projetos_campos_por_tipo check (
    (tipo = 'dev' and estilo_arquitetural is not null and arquitetura is not null)
    or (tipo in ('geral', 'conteudo', 'servico') and estilo_arquitetural is null and arquitetura is null and capacidades = '{}')
  );

comment on column public.projetos.fase is 'Fase de vida (D3). O status (v1) é derivado dela pelo trigger projetos_a_fase_e_status.';
comment on column public.projetos.fase_alterada_em is 'Quando a fase mudou pela última vez; gravada só pelo trigger.';
comment on column public.projetos.fixado_hoje is 'Fixado na tela Hoje (D5); no máximo 5 itens somando projetos e tarefas.';
comment on column public.projetos.tipo is 'dev (Software, com parte técnica), geral, conteudo ou servico (sem parte técnica).';

create index projetos_cliente_id_idx on public.projetos (cliente_id) where cliente_id is not null;

-- Preenche a fase das linhas existentes sem disparar o trigger de datas (que
-- mexeria em atualizado_em e faria todo projeto parecer editado hoje).
alter table public.projetos disable trigger projetos_registrar_datas;
update public.projetos
set fase = case status when 'backlog' then 'ideia' when 'desenvolvimento' then 'desenvolvimento' else 'pronto' end,
    fase_alterada_em = coalesce(concluido_em, inicio_desenvolvimento_em, criado_em);
alter table public.projetos enable trigger projetos_registrar_datas;

-- Fase e status sempre coerentes. Roda antes de projetos_registrar_datas (os
-- triggers BEFORE disparam em ordem alfabética), que então grava as datas do status.
create function public.sincronizar_fase_e_status()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    -- A v1 grava só o status (a fase fica no padrão); a v2 grava a fase.
    if new.fase = 'ideia' and new.status <> 'backlog' then
      new.fase := case new.status when 'desenvolvimento' then 'desenvolvimento' else 'pronto' end;
    else
      new.status := case
        when new.fase in ('ideia', 'desenho', 'pausado') then 'backlog'
        when new.fase = 'desenvolvimento' then 'desenvolvimento'
        else 'concluido'
      end;
    end if;
    new.fase_alterada_em := now();
  elsif new.fase is distinct from old.fase then
    new.status := case
      when new.fase in ('ideia', 'desenho', 'pausado') then 'backlog'
      when new.fase = 'desenvolvimento' then 'desenvolvimento'
      else 'concluido'
    end;
    new.fase_alterada_em := now();
  elsif new.status is distinct from old.status then
    new.fase := case new.status when 'backlog' then 'ideia' when 'desenvolvimento' then 'desenvolvimento' else 'pronto' end;
    new.fase_alterada_em := now();
  end if;

  -- Projeto terminado (as fases que valem status Concluído) sai de Hoje sozinho e
  -- libera a vaga; sem isto, um fixado em Produção ocuparia vaga sem aparecer (RN-21).
  if new.fase in ('pronto', 'em_producao', 'encerrado') then
    new.fixado_hoje := false;
  end if;
  return new;
end;
$$;

create trigger projetos_a_fase_e_status
  before insert or update on public.projetos
  for each row execute function public.sincronizar_fase_e_status();

-- O cliente vinculado precisa ser do mesmo dono. Roda sob o RLS de quem grava:
-- o cliente de outro usuário é invisível e cai no "não existe".
create function public.conferir_cliente_do_projeto()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.cliente_id is not null
    and (tg_op = 'INSERT' or new.cliente_id is distinct from old.cliente_id)
    and not exists (select 1 from public.clientes c where c.id = new.cliente_id and c.user_id = new.user_id)
  then
    raise exception 'Cliente não encontrado' using errcode = 'P0002';
  end if;
  return new;
end;
$$;

create trigger projetos_cliente_do_dono
  before insert or update of cliente_id on public.projetos
  for each row execute function public.conferir_cliente_do_projeto();

-- Tarefas (Atualizações): prioridade, prazo e fixado (D5, D15).
alter table public.atualizacoes
  add column prioridade text not null default 'media'
    constraint atualizacoes_prioridade_valida check (prioridade in ('alta', 'media', 'baixa')),
  add column prazo date,
  add column fixado_hoje boolean not null default false;

comment on column public.atualizacoes.fixado_hoje is 'Fixada na tela Hoje (D5); no máximo 5 itens somando projetos e tarefas.';

create function public.desafixar_atualizacao_concluida()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'concluido' then
    new.fixado_hoje := false;
  end if;
  return new;
end;
$$;

-- "desafixar" vem antes de "limite" na ordem alfabética: a tarefa concluída nunca conta.
create trigger atualizacoes_desafixar_ao_concluir
  before insert or update on public.atualizacoes
  for each row execute function public.desafixar_atualizacao_concluida();

-- Limite de 5 fixados (RN-21), somando projetos e tarefas. A trava por usuário
-- serializa duas fixações simultâneas, que de outro modo contariam 4 cada uma.
create function public.conferir_limite_fixados()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_total integer;
begin
  if new.fixado_hoje and (tg_op = 'INSERT' or not old.fixado_hoje) then
    perform pg_advisory_xact_lock(hashtextextended('fixados:' || new.user_id::text, 0));
    select (select count(*) from public.projetos p where p.user_id = new.user_id and p.fixado_hoje)
      + (select count(*) from public.atualizacoes a where a.user_id = new.user_id and a.fixado_hoje)
    into v_total;
    if v_total >= 5 then
      raise exception 'Hoje aceita até 5 itens fixados' using errcode = 'GF001';
    end if;
  end if;
  return new;
end;
$$;

create trigger projetos_limite_fixados
  before insert or update of fixado_hoje on public.projetos
  for each row execute function public.conferir_limite_fixados();
create trigger atualizacoes_limite_fixados
  before insert or update of fixado_hoje on public.atualizacoes
  for each row execute function public.conferir_limite_fixados();

create index projetos_fixados_idx on public.projetos (user_id) where fixado_hoje;
create index atualizacoes_fixadas_idx on public.atualizacoes (user_id) where fixado_hoje;

grant insert (fase, prioridade, prazo, fixado_hoje, cliente_id), update (fase, prioridade, prazo, fixado_hoje, cliente_id)
  on table public.projetos to authenticated;
grant insert (prioridade, prazo, fixado_hoje), update (prioridade, prazo, fixado_hoje)
  on table public.atualizacoes to authenticated;

-- Como a v4, sem XP (D2) e com os campos de gestão. Na criação a fase é
-- obrigatória (o status sai dela pelo trigger); na edição a fase não muda (o
-- Quadro e o detalhe mudam). Mesmos erros da v4, mais P0002 para cliente alheio.
create function public.salvar_missao_v5(
  p_id uuid,
  p_tipo text,
  p_nome text,
  p_descricao text,
  p_arquitetura text,
  p_estilo text,
  p_capacidades text[],
  p_fase text,
  p_prioridade text,
  p_prazo date,
  p_cliente_id uuid,
  p_stacks text[],
  p_tags text[],
  p_links jsonb
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid;
  v_stacks text[];
  v_tags text[];
  v_capacidades text[] := '{}';
  v_arquitetura text;
  v_estilo text;
  v_minimo_stacks integer := 0;
  v_links jsonb := coalesce(p_links, '[]'::jsonb);
begin
  -- Só Software (dev) tem parte técnica; nos outros tipos ela é descartada.
  if p_tipo = 'dev' then
    if p_arquitetura is null or btrim(p_arquitetura) = '' then
      raise exception 'A estrutura e arquitetura é obrigatória' using errcode = '22023';
    end if;
    v_arquitetura := p_arquitetura;
    v_estilo := p_estilo;
    v_minimo_stacks := 1;
    select coalesce(array_agg(distinct c order by c), '{}')
    into v_capacidades
    from unnest(coalesce(p_capacidades, '{}')) as c;
  end if;

  select coalesce(array_agg(d.nome order by d.ordem), '{}')
  into v_stacks
  from (
    select distinct on (lower(btrim(s.nome))) btrim(s.nome) as nome, s.ordem
    from unnest(coalesce(p_stacks, '{}')) with ordinality as s(nome, ordem)
    where btrim(s.nome) <> ''
    order by lower(btrim(s.nome)), s.ordem
  ) as d;

  if cardinality(v_stacks) not between v_minimo_stacks and 20 then
    raise exception 'O projeto aceita de % a 20 stacks; recebeu %', v_minimo_stacks, cardinality(v_stacks)
      using errcode = '22023';
  end if;

  select coalesce(array_agg(d.nome order by d.ordem), '{}')
  into v_tags
  from (
    select distinct on (lower(btrim(t.nome))) btrim(t.nome) as nome, t.ordem
    from unnest(coalesce(p_tags, '{}')) with ordinality as t(nome, ordem)
    where btrim(t.nome) <> ''
    order by lower(btrim(t.nome)), t.ordem
  ) as d;

  if cardinality(v_tags) > 10 then
    raise exception 'O projeto aceita até 10 tags; recebeu %', cardinality(v_tags) using errcode = '22023';
  end if;

  if jsonb_typeof(v_links) <> 'array' or jsonb_array_length(v_links) > 20 then
    raise exception 'Os links precisam ser uma lista de até 20 itens' using errcode = '22023';
  end if;

  if p_id is null then
    if p_fase is null then
      raise exception 'A fase inicial é obrigatória' using errcode = '22023';
    end if;
    insert into public.projetos (
      tipo, nome, descricao, arquitetura, estilo_arquitetural, capacidades, fase, prioridade, prazo, cliente_id
    )
    values (
      p_tipo, btrim(p_nome), p_descricao, v_arquitetura, v_estilo, v_capacidades, p_fase,
      coalesce(p_prioridade, 'media'), p_prazo, p_cliente_id
    )
    returning id into v_id;
  else
    update public.projetos
    set tipo = p_tipo,
        nome = btrim(p_nome),
        descricao = p_descricao,
        arquitetura = v_arquitetura,
        estilo_arquitetural = v_estilo,
        capacidades = v_capacidades,
        prioridade = coalesce(p_prioridade, 'media'),
        prazo = p_prazo,
        cliente_id = p_cliente_id
    where id = p_id
    returning id into v_id;
    if v_id is null then
      raise exception 'Projeto não encontrado' using errcode = 'P0002';
    end if;
  end if;

  insert into public.stacks (nome)
  select unnest(v_stacks)
  on conflict (user_id, nome_normalizado) do nothing;

  delete from public.projeto_stacks where projeto_id = v_id;
  insert into public.projeto_stacks (projeto_id, stack_id)
  select v_id, s.id
  from public.stacks s
  where s.user_id = (select auth.uid())
    and s.nome_normalizado in (select lower(n) from unnest(v_stacks) as n);

  insert into public.tags (nome)
  select unnest(v_tags)
  on conflict (user_id, nome_normalizado) do nothing;

  delete from public.projeto_tags where projeto_id = v_id;
  insert into public.projeto_tags (projeto_id, tag_id)
  select v_id, t.id
  from public.tags t
  where t.user_id = (select auth.uid())
    and t.nome_normalizado in (select lower(n) from unnest(v_tags) as n);

  delete from public.projeto_links where projeto_id = v_id;
  insert into public.projeto_links (projeto_id, url, titulo, ordem)
  select v_id, l.item ->> 'url', nullif(btrim(l.item ->> 'titulo'), ''), (l.posicao - 1)::smallint
  from jsonb_array_elements(v_links) with ordinality as l(item, posicao);

  return v_id;
end;
$$;

comment on function public.salvar_missao_v5(uuid, text, text, text, text, text, text[], text, text, date, uuid, text[], text[], jsonb) is
  'Cria ou edita um projeto com stacks, tags, links e os campos de gestão, numa transação, sem XP (Painel v2). Devolve o id.';

revoke execute on function public.salvar_missao_v5(uuid, text, text, text, text, text, text[], text, text, date, uuid, text[], text[], jsonb) from public, anon;
grant execute on function public.salvar_missao_v5(uuid, text, text, text, text, text, text[], text, text, date, uuid, text[], text[], jsonb) to authenticated;

-- Export (RF-14) com os clientes. As colunas novas de projetos e atualizacoes
-- entram sozinhas (to_jsonb da linha inteira).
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
    ), '[]'::jsonb)
  );
$$;
