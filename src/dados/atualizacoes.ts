import type { DadosAtualizacao } from '@/dominio/atualizacoes/campos';
import { intervaloDaPagina, type FiltrosAtualizacoes } from '@/dominio/atualizacoes/filtros';
import { ehPrioridade, ehStatusMissao, type Prioridade, type StatusMissao } from '@/dominio/missoes/campos';
import type { criarClienteServidor } from '@/lib/supabase/servidor';

import { ErroDeMissao, mudarColuna, type ResultadoGravacao, type SituacaoMudanca } from './missoes';

/**
 * Acesso às Atualizações (tarefas na interface) no Postgres, com a sessão do
 * usuário: o RLS só deixa ler e gravar as do próprio dono, ligadas a projetos dele.
 */

type ClienteSupabase = Awaited<ReturnType<typeof criarClienteServidor>>;

export type Atualizacao = {
  id: string;
  projetoId: string;
  nomeMissao: string;
  titulo: string;
  descricao: string;
  status: StatusMissao;
  prioridade: Prioridade;
  /** Data `AAAA-MM-DD`, ou `null` sem prazo. */
  prazo: string | null;
  fixadoHoje: boolean;
  concluidoEm: string | null;
  criadoEm: string;
  atualizadoEm: string;
};

export type LinhaAtualizacao = {
  id: string;
  projeto_id: string;
  titulo: string;
  descricao: string;
  status: string;
  prioridade: string;
  prazo: string | null;
  fixado_hoje: boolean;
  concluido_em: string | null;
  criado_em: string;
  atualizado_em: string;
  projetos: { nome: string } | ReadonlyArray<{ nome: string }> | null;
};

const COLUNAS_ATUALIZACAO =
  'id, projeto_id, titulo, descricao, status, prioridade, prazo, fixado_hoje, concluido_em, criado_em, atualizado_em, projetos(nome)';

/**
 * Converte a linha do banco no formato das telas.
 *
 * @throws {Error} Se o status ou a prioridade vindos do banco forem desconhecidos.
 */
export function mapearAtualizacao(linha: LinhaAtualizacao): Atualizacao {
  if (!ehStatusMissao(linha.status)) {
    throw new Error(`Status de Atualização desconhecido: ${linha.status}`);
  }
  if (!ehPrioridade(linha.prioridade)) {
    throw new Error(`Prioridade desconhecida: ${linha.prioridade}`);
  }
  const missao = Array.isArray(linha.projetos) ? linha.projetos[0] : linha.projetos;
  return {
    id: linha.id,
    projetoId: linha.projeto_id,
    nomeMissao: missao?.nome ?? '',
    titulo: linha.titulo,
    descricao: linha.descricao,
    status: linha.status,
    prioridade: linha.prioridade,
    prazo: linha.prazo,
    fixadoHoje: linha.fixado_hoje,
    concluidoEm: linha.concluido_em,
    criadoEm: linha.criado_em,
    atualizadoEm: linha.atualizado_em,
  };
}

/**
 * Tarefas de um projeto, da mais nova para a mais antiga.
 *
 * @throws {ErroDeMissao} Se a consulta falhar.
 */
export async function listarAtualizacoesDaMissao(
  supabase: ClienteSupabase,
  projetoId: string,
): Promise<Atualizacao[]> {
  const { data, error } = await supabase
    .from('atualizacoes')
    .select(COLUNAS_ATUALIZACAO)
    .eq('projeto_id', projetoId)
    .order('criado_em', { ascending: false })
    .order('id', { ascending: false });
  if (error) throw new ErroDeMissao('listar_atualizacoes', error.code);
  return (data as unknown as LinhaAtualizacao[]).map(mapearAtualizacao);
}

/**
 * Uma página de tarefas, com filtros de status e projeto.
 *
 * @returns Os itens da página e o total que casa com os filtros.
 * @throws {ErroDeMissao} Se a consulta falhar.
 */
export async function listarAtualizacoes(
  supabase: ClienteSupabase,
  filtros: FiltrosAtualizacoes,
): Promise<{ itens: Atualizacao[]; total: number }> {
  const { de, ate } = intervaloDaPagina(filtros.pagina);
  let consulta = supabase.from('atualizacoes').select(COLUNAS_ATUALIZACAO, { count: 'exact' });
  if (filtros.status) consulta = consulta.eq('status', filtros.status);
  if (filtros.missao) consulta = consulta.eq('projeto_id', filtros.missao);
  const { data, error, count } = await consulta
    .order('criado_em', { ascending: false })
    .order('id', { ascending: false })
    .range(de, ate);
  if (error) throw new ErroDeMissao('listar_atualizacoes', error.code);
  return { itens: (data as unknown as LinhaAtualizacao[]).map(mapearAtualizacao), total: count ?? 0 };
}

/**
 * Tarefas ainda abertas de todos os projetos (a tela Hoje filtra por prazo e fixado).
 *
 * @throws {ErroDeMissao} Se a consulta falhar.
 */
export async function listarAtualizacoesAbertas(supabase: ClienteSupabase): Promise<Atualizacao[]> {
  const { data, error } = await supabase
    .from('atualizacoes')
    .select(COLUNAS_ATUALIZACAO)
    .neq('status', 'concluido')
    .order('criado_em', { ascending: false });
  if (error) throw new ErroDeMissao('listar_atualizacoes_abertas', error.code);
  return (data as unknown as LinhaAtualizacao[]).map(mapearAtualizacao);
}

/**
 * Cria uma tarefa no status Backlog (padrão da tabela).
 *
 * @returns O id criado, ou o SQLSTATE (42501 se o projeto não é do usuário).
 */
export async function criarAtualizacao(
  supabase: ClienteSupabase,
  dados: DadosAtualizacao,
): Promise<ResultadoGravacao> {
  const { data, error } = await supabase
    .from('atualizacoes')
    .insert({
      projeto_id: dados.projetoId,
      titulo: dados.titulo,
      descricao: dados.descricao,
      prioridade: dados.prioridade,
      prazo: dados.prazo,
    })
    .select('id')
    .single();
  if (error) return { ok: false, codigo: error.code };
  return { ok: true, id: data.id as string };
}

/**
 * Edita os campos de uma tarefa (o status muda por {@link mudarStatusDaAtualizacao}).
 *
 * @returns O id, `P0002` se não existe (ou é de outro usuário), ou o SQLSTATE.
 */
export async function editarAtualizacao(
  supabase: ClienteSupabase,
  id: string,
  dados: DadosAtualizacao,
): Promise<ResultadoGravacao> {
  const { data, error } = await supabase
    .from('atualizacoes')
    .update({
      projeto_id: dados.projetoId,
      titulo: dados.titulo,
      descricao: dados.descricao,
      prioridade: dados.prioridade,
      prazo: dados.prazo,
    })
    .eq('id', id)
    .select('id');
  if (error) return { ok: false, codigo: error.code };
  return data.length > 0 ? { ok: true, id } : { ok: false, codigo: 'P0002' };
}

/**
 * Muda só o status; repetir o atual não grava nada. Concluir tira de Hoje (trigger).
 *
 * @throws {ErroDeMissao} Se a gravação falhar.
 */
export function mudarStatusDaAtualizacao(
  supabase: ClienteSupabase,
  id: string,
  status: StatusMissao,
): Promise<SituacaoMudanca> {
  return mudarColuna(supabase, 'atualizacoes', id, 'status', status, 'mudar_status_atualizacao');
}

/**
 * Exclui uma tarefa.
 *
 * @returns `true` se excluiu, `false` se já não existia.
 * @throws {ErroDeMissao} Se a exclusão falhar.
 */
export async function apagarAtualizacao(supabase: ClienteSupabase, id: string): Promise<boolean> {
  const { data, error } = await supabase.from('atualizacoes').delete().eq('id', id).select('id');
  if (error) throw new ErroDeMissao('excluir_atualizacao', error.code);
  return data.length > 0;
}
