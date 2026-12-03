import {
  ehEstiloArquitetural,
  ehFaseProjeto,
  ehPrioridade,
  ehTipoProjeto,
  type Capacidade,
  type DadosMissao,
  type EstiloArquitetural,
  type FaseProjeto,
  type LinkReferencia,
  type Prioridade,
  type TipoSemTecnica,
} from '@/dominio/missoes/campos';
import type { criarClienteServidor } from '@/lib/supabase/servidor';

/**
 * Acesso às Missões (projetos) no Postgres, sempre com a sessão do usuário: o
 * RLS garante que cada consulta só enxerga e altera os projetos do próprio dono.
 * A v2 não chama as funções do jogo (XP): grava direto ou por `salvar_missao_v5`.
 */

type ClienteSupabase = Awaited<ReturnType<typeof criarClienteServidor>>;

type CamposComuns = {
  id: string;
  nome: string;
  descricao: string;
  fase: FaseProjeto;
  prioridade: Prioridade;
  /** Data `AAAA-MM-DD`, ou `null` sem prazo. */
  prazo: string | null;
  fixadoHoje: boolean;
  clienteId: string | null;
  clienteNome: string | null;
  /** Stacks (Software) ou ferramentas (outros tipos), em ordem alfabética. */
  stacks: string[];
  tags: string[];
  links: LinkReferencia[];
  faseAlteradaEm: string | null;
  concluidoEm: string | null;
  criadoEm: string;
  atualizadoEm: string;
};

export type MissaoDesenvolvimento = CamposComuns & {
  tipo: 'dev';
  /** `null` só em projeto criado pela sincronia (Fase 2), antes de o dono descrever. */
  arquitetura: string | null;
  estilo: EstiloArquitetural | null;
  capacidades: Capacidade[];
};

/** Conteúdo, Serviço ou Geral (RN-15): sem parte técnica. */
export type MissaoGeral = CamposComuns & { tipo: TipoSemTecnica };

export type Missao = MissaoDesenvolvimento | MissaoGeral;

/** Nome embutido pelo PostgREST: objeto, lista (formato alternativo) ou nulo (sem acesso). */
type NomeEmbutido = { nome: string } | ReadonlyArray<{ nome: string }> | null;

/** Linha de `projetos` com cliente, stacks, tags e links embutidos pelo PostgREST. */
export type LinhaMissao = {
  id: string;
  tipo: string;
  nome: string;
  descricao: string;
  arquitetura: string | null;
  estilo_arquitetural: string | null;
  capacidades: string[];
  fase: string;
  prioridade: string;
  prazo: string | null;
  fixado_hoje: boolean;
  cliente_id: string | null;
  fase_alterada_em: string | null;
  concluido_em: string | null;
  criado_em: string;
  atualizado_em: string;
  clientes: NomeEmbutido;
  projeto_stacks: ReadonlyArray<{ stacks: NomeEmbutido }>;
  projeto_tags: ReadonlyArray<{ tags: NomeEmbutido }>;
  projeto_links: ReadonlyArray<{ url: string; titulo: string | null; ordem: number }>;
};

const COLUNAS_MISSAO =
  'id, tipo, nome, descricao, arquitetura, estilo_arquitetural, capacidades, fase, prioridade, prazo, fixado_hoje, cliente_id, fase_alterada_em, concluido_em, criado_em, atualizado_em, clientes(nome), projeto_stacks(stacks(nome)), projeto_tags(tags(nome)), projeto_links(url, titulo, ordem)';

function nomesDe(item: NomeEmbutido): string[] {
  if (item === null) return [];
  return (Array.isArray(item) ? item : [item]).map(({ nome }) => nome);
}

function nomesEmOrdem(nomes: ReadonlyArray<NomeEmbutido>): string[] {
  return nomes.flatMap(nomesDe).sort((a, b) => a.localeCompare(b, 'pt-BR', { sensitivity: 'base' }));
}

/**
 * Converte a linha do banco no formato das telas.
 *
 * @param linha - Linha de `projetos` com cliente, stacks, tags e links embutidos.
 * @returns A Missão, com stacks e tags em ordem alfabética e links na ordem da tela.
 * @throws {Error} Se o tipo, a fase, a prioridade ou o estilo vindo do banco for desconhecido.
 */
export function mapearMissao(linha: LinhaMissao): Missao {
  if (!ehTipoProjeto(linha.tipo)) throw new Error(`Tipo de projeto desconhecido: ${linha.tipo}`);
  if (!ehFaseProjeto(linha.fase)) throw new Error(`Fase de projeto desconhecida: ${linha.fase}`);
  if (!ehPrioridade(linha.prioridade)) throw new Error(`Prioridade desconhecida: ${linha.prioridade}`);
  const comuns: CamposComuns = {
    id: linha.id,
    nome: linha.nome,
    descricao: linha.descricao,
    fase: linha.fase,
    prioridade: linha.prioridade,
    prazo: linha.prazo,
    fixadoHoje: linha.fixado_hoje,
    clienteId: linha.cliente_id,
    clienteNome: nomesDe(linha.clientes)[0] ?? null,
    stacks: nomesEmOrdem(linha.projeto_stacks.map(({ stacks }) => stacks)),
    tags: nomesEmOrdem(linha.projeto_tags.map(({ tags }) => tags)),
    links: [...linha.projeto_links]
      .sort((a, b) => a.ordem - b.ordem)
      .map(({ url, titulo }) => ({ url, titulo })),
    faseAlteradaEm: linha.fase_alterada_em,
    concluidoEm: linha.concluido_em,
    criadoEm: linha.criado_em,
    atualizadoEm: linha.atualizado_em,
  };
  if (linha.tipo !== 'dev') return { ...comuns, tipo: linha.tipo };

  const estilo = linha.estilo_arquitetural;
  if (estilo !== null && !ehEstiloArquitetural(estilo)) {
    throw new Error(`Estilo arquitetural desconhecido: ${estilo}`);
  }
  return {
    ...comuns,
    tipo: 'dev',
    arquitetura: linha.arquitetura,
    estilo,
    // O CHECK projetos_capacidades_validas garante a lista no banco.
    capacidades: linha.capacidades as Capacidade[],
  };
}

/** Falha de leitura ou gravação no Supabase; a ação decide a mensagem e o log. */
export class ErroDeMissao extends Error {
  constructor(
    readonly operacao: string,
    readonly codigo: string | undefined,
  ) {
    super(`Falha em ${operacao} (${codigo ?? 'sem código'})`);
    this.name = 'ErroDeMissao';
  }
}

/**
 * Todos os projetos do usuário, do editado mais recentemente ao mais antigo.
 *
 * @throws {ErroDeMissao} Se a consulta falhar.
 */
export async function listarMissoes(supabase: ClienteSupabase): Promise<Missao[]> {
  const { data, error } = await supabase
    .from('projetos')
    .select(COLUNAS_MISSAO)
    .order('atualizado_em', { ascending: false });
  if (error) throw new ErroDeMissao('listar_missoes', error.code);
  return (data as unknown as LinhaMissao[]).map(mapearMissao);
}

/**
 * Um projeto do usuário.
 *
 * @returns O projeto, ou `null` se não existe ou é de outro usuário.
 * @throws {ErroDeMissao} Se a consulta falhar.
 */
export async function obterMissao(supabase: ClienteSupabase, id: string): Promise<Missao | null> {
  const { data, error } = await supabase.from('projetos').select(COLUNAS_MISSAO).eq('id', id).maybeSingle();
  if (error) throw new ErroDeMissao('obter_missao', error.code);
  return data ? mapearMissao(data as unknown as LinhaMissao) : null;
}

/**
 * Nomes das stacks já usadas, para sugerir no formulário.
 *
 * @throws {ErroDeMissao} Se a consulta falhar.
 */
export async function listarNomesDeStacks(supabase: ClienteSupabase): Promise<string[]> {
  const { data, error } = await supabase.from('stacks').select('nome').order('nome');
  if (error) throw new ErroDeMissao('listar_stacks', error.code);
  return data.map(({ nome }) => nome as string);
}

/**
 * Nomes das tags já usadas, para sugerir no formulário.
 *
 * @throws {ErroDeMissao} Se a consulta falhar.
 */
export async function listarNomesDeTags(supabase: ClienteSupabase): Promise<string[]> {
  const { data, error } = await supabase.from('tags').select('nome').order('nome');
  if (error) throw new ErroDeMissao('listar_tags', error.code);
  return data.map(({ nome }) => nome as string);
}

export type ResumoMissao = { id: string; nome: string };

/**
 * Id e nome de todos os projetos, em ordem alfabética (seletor das tarefas).
 *
 * @throws {ErroDeMissao} Se a consulta falhar.
 */
export async function listarResumoDasMissoes(supabase: ClienteSupabase): Promise<ResumoMissao[]> {
  const { data, error } = await supabase.from('projetos').select('id, nome').order('nome');
  if (error) throw new ErroDeMissao('listar_resumo_missoes', error.code);
  return data.map(({ id, nome }) => ({ id: id as string, nome: nome as string }));
}

export type ResultadoGravacao = { ok: true; id: string } | { ok: false; codigo: string | undefined };

/**
 * Cria (`id` nulo) ou edita um projeto com stacks, tags, links e campos de
 * gestão, numa transação (`salvar_missao_v5`, sem XP).
 *
 * @returns O id gravado, ou o SQLSTATE para a ação traduzir.
 */
export async function salvarMissao(
  supabase: ClienteSupabase,
  id: string | null,
  dados: DadosMissao,
): Promise<ResultadoGravacao> {
  const tecnicos =
    dados.tipo === 'dev'
      ? { p_arquitetura: dados.arquitetura, p_estilo: dados.estilo, p_capacidades: dados.capacidades }
      : { p_arquitetura: null, p_estilo: null, p_capacidades: null };
  const { data, error } = await supabase.rpc('salvar_missao_v5', {
    p_id: id,
    p_tipo: dados.tipo,
    p_nome: dados.nome,
    p_descricao: dados.descricao,
    ...tecnicos,
    p_fase: dados.fase,
    p_prioridade: dados.prioridade,
    p_prazo: dados.prazo,
    p_cliente_id: dados.clienteId,
    p_stacks: dados.stacks,
    p_tags: dados.tags,
    p_links: dados.links,
  });
  if (error) return { ok: false, codigo: error.code };
  return { ok: true, id: data as string };
}

export type SituacaoMudanca = 'movida' | 'sem_mudanca' | 'inexistente';

type TabelaComItem = 'projetos' | 'atualizacoes';

/**
 * Muda uma coluna de um item só se o valor for diferente, e diz o que houve.
 * Repetir o valor atual não grava nada (idempotente).
 *
 * @param operacao - Nome da operação, para o erro.
 * @returns `movida`, `sem_mudanca` ou `inexistente` (inclusive de outro usuário).
 * @throws {ErroDeMissao} Se a gravação falhar (inclui `GF001`, limite de fixados).
 */
export async function mudarColuna(
  supabase: ClienteSupabase,
  tabela: TabelaComItem,
  id: string,
  coluna: 'fase' | 'status' | 'fixado_hoje',
  valor: string | boolean,
  operacao: string,
): Promise<SituacaoMudanca> {
  const { data, error } = await supabase
    .from(tabela)
    .update({ [coluna]: valor })
    .eq('id', id)
    .neq(coluna, valor)
    .select('id');
  if (error) throw new ErroDeMissao(operacao, error.code);
  if (data.length > 0) return 'movida';
  const { data: existente, error: erroLeitura } = await supabase
    .from(tabela)
    .select('id')
    .eq('id', id)
    .maybeSingle();
  if (erroLeitura) throw new ErroDeMissao(operacao, erroLeitura.code);
  return existente ? 'sem_mudanca' : 'inexistente';
}

/**
 * Muda a fase do projeto (D3); o banco deriva o status e grava a data da fase.
 *
 * @throws {ErroDeMissao} Se a gravação falhar.
 */
export function mudarFaseDaMissao(supabase: ClienteSupabase, id: string, fase: FaseProjeto) {
  return mudarColuna(supabase, 'projetos', id, 'fase', fase, 'mudar_fase');
}

/**
 * Fixa ou solta um projeto ou tarefa na tela Hoje (RF-34, RN-21). O banco recusa o
 * 6º fixado com `GF001`.
 *
 * @throws {ErroDeMissao} Se a gravação falhar.
 */
export function fixarEmHoje(supabase: ClienteSupabase, tabela: TabelaComItem, id: string, fixado: boolean) {
  return mudarColuna(supabase, tabela, id, 'fixado_hoje', fixado, 'fixar_em_hoje');
}

/**
 * Exclui um projeto (as tarefas vão junto, RN-04).
 *
 * @returns `true` se excluiu, `false` se já não existia.
 * @throws {ErroDeMissao} Se a exclusão falhar.
 */
export async function apagarMissao(supabase: ClienteSupabase, id: string): Promise<boolean> {
  const { data, error } = await supabase.from('projetos').delete().eq('id', id).select('id');
  if (error) throw new ErroDeMissao('excluir_missao', error.code);
  return data.length > 0;
}
