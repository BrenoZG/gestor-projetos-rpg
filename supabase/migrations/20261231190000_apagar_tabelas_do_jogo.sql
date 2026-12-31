-- Fase 3 do Painel v2 (Limpeza): apaga as tabelas e funções do jogo (ADR-0012).
-- Contração: a 2.2.2 já não usa nenhuma delas, então ela e a 2.3.0 funcionam com
-- esta migration aplicada (operacao.md §4). Voltar para antes da 2.2.2 quebra o login.
--
-- APAGA DADOS: personagem e eventos_xp. Antes do deploy, baixe o JSON em
-- Configurações -> Exportar meus dados; é a única cópia depois daqui.
--
-- Reversão: recriar a estrutura pelas migrations 20261023224509, 20261031125600,
-- 20261031175913 e 20261031203000 numa migration nova. As linhas só voltam do JSON.
--
-- Sem CASCADE de propósito: se algo ainda depender do jogo, a migration falha inteira.

-- O export para de ler as tabelas antes de elas sumirem.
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

-- Este trigger também impedia apagar um usuário com projetos pela API de Auth.
drop trigger revogar_xp_de_criacao on public.projetos;
drop trigger revogar_xp_de_criacao on public.atualizacoes;
drop function public.revogar_xp_de_criacao();

drop function public.salvar_missao_v4(uuid, text, text, text, text, text, text[], text, text[], text[], jsonb, integer);
drop function public.criar_atualizacao(uuid, text, text, integer);
drop function public.mudar_status_missao(uuid, text, integer, text);
drop function public.mudar_status_atualizacao(uuid, text, integer, text);
drop function public.maestria();
drop function public.resumo_xp();
drop function public.registrar_nivel_maximo(integer);
drop function public.marcar_conquista_vista(integer);
drop function public.trilha_do_tipo(text);

drop table public.eventos_xp;
drop table public.personagem;
