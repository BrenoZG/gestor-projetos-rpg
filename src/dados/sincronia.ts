import type { AgenteSincronizado } from '@/dominio/agentes/equipe';
import type { criarClienteServidor } from '@/lib/supabase/servidor';

/**
 * Acesso à sincronia (ADR-0013) com a sessão do dono: lê a chave (sem o hash),
 * gera e revoga pelas funções do banco, e lê as fotografias enviadas pelo PC.
 * O RLS garante que cada consulta só enxerga as linhas do próprio dono.
 */

type ClienteSupabase = Awaited<ReturnType<typeof criarClienteServidor>>;

export class ErroDeSincronia extends Error {
  constructor(
    readonly operacao: string,
    readonly codigo: string | undefined,
  ) {
    super(`${operacao} falhou${codigo ? ` (${codigo})` : ''}`);
    this.name = 'ErroDeSincronia';
  }
}

export type EstadoDaChave = {
  /** Chave ativa, se houver: só datas, nunca a chave nem o hash. */
  ativa: { criadaEm: string; ultimoUsoEm: string | null } | null;
  /** Último envio aceito, de qualquer chave (também as revogadas). */
  ultimaSincronia: string | null;
};

type LinhaChave = { criada_em: string; ultimo_uso_em: string | null; revogada_em: string | null };

/**
 * Situação da chave e hora da última sincronia (RF-35, RF-38).
 *
 * @throws {ErroDeSincronia} Se o banco falhar.
 */
export async function lerEstadoDaChave(supabase: ClienteSupabase): Promise<EstadoDaChave> {
  const { data, error } = await supabase
    .from('chaves_sincronia')
    .select('criada_em, ultimo_uso_em, revogada_em')
    .order('criada_em', { ascending: false })
    .returns<LinhaChave[]>();
  if (error) throw new ErroDeSincronia('ler_chaves_sincronia', error.code);

  const ativa = data.find((linha) => linha.revogada_em === null) ?? null;
  const usos = data.map((linha) => linha.ultimo_uso_em).filter((uso): uso is string => uso !== null);
  const ultimaSincronia = usos.length > 0 ? usos.reduce((maior, uso) => (uso > maior ? uso : maior)) : null;
  return {
    ativa: ativa ? { criadaEm: ativa.criada_em, ultimoUsoEm: ativa.ultimo_uso_em } : null,
    ultimaSincronia,
  };
}

/**
 * Guarda o hash de uma chave nova e revoga a anterior (RF-35).
 *
 * @throws {ErroDeSincronia} Se o banco recusar.
 */
export async function registrarChave(supabase: ClienteSupabase, hash: string): Promise<void> {
  const { error } = await supabase.rpc('registrar_chave_sincronia', { p_hash: hash });
  if (error) throw new ErroDeSincronia('registrar_chave_sincronia', error.code);
}

/**
 * Revoga a chave ativa (RF-35). Sem chave ativa, não faz nada.
 *
 * @throws {ErroDeSincronia} Se o banco recusar.
 */
export async function revogarChave(supabase: ClienteSupabase): Promise<void> {
  const { error } = await supabase.rpc('revogar_chave_sincronia');
  if (error) throw new ErroDeSincronia('revogar_chave_sincronia', error.code);
}

type LinhaAgente = {
  nome: string;
  descricao: string;
  modelo: string | null;
  esforco: string | null;
  sincronizado_em: string;
};

/**
 * Agentes enviados pelo PC, em ordem alfabética (RF-39).
 *
 * @throws {ErroDeSincronia} Se o banco falhar.
 */
export async function listarAgentes(supabase: ClienteSupabase): Promise<AgenteSincronizado[]> {
  const { data, error } = await supabase
    .from('sinc_agentes')
    .select('nome, descricao, modelo, esforco, sincronizado_em')
    .order('nome')
    .returns<LinhaAgente[]>();
  if (error) throw new ErroDeSincronia('listar_agentes', error.code);
  return data.map((linha) => ({
    nome: linha.nome,
    descricao: linha.descricao,
    modelo: linha.modelo,
    esforco: linha.esforco,
    sincronizadoEm: linha.sincronizado_em,
  }));
}

export type Sessao = { pasta: string; inicio: string; duracaoS: number; custoUsd: number | null };

type LinhaSessao = { pasta: string; inicio: string; duracao_s: number; custo_usd: number | string | null };

/** Linhas por página: o mesmo teto (`max_rows`) que a Data API aplica a cada consulta. */
const LINHAS_POR_PAGINA = 1000;

/**
 * Sessões iniciadas a partir de uma data, lidas em páginas para passar do
 * teto de linhas da Data API (RF-39).
 *
 * @param desde - Início do período, em ISO 8601.
 * @throws {ErroDeSincronia} Se o banco falhar.
 */
export async function listarSessoesDesde(supabase: ClienteSupabase, desde: string): Promise<Sessao[]> {
  const sessoes: Sessao[] = [];
  for (let inicio = 0; ; inicio += LINHAS_POR_PAGINA) {
    const { data, error } = await supabase
      .from('sinc_sessoes')
      .select('pasta, inicio, duracao_s, custo_usd')
      .gte('inicio', desde)
      .order('inicio')
      .order('sessao')
      .range(inicio, inicio + LINHAS_POR_PAGINA - 1)
      .returns<LinhaSessao[]>();
    if (error) throw new ErroDeSincronia('listar_sessoes', error.code);
    for (const linha of data) {
      sessoes.push({
        pasta: linha.pasta,
        inicio: linha.inicio,
        duracaoS: linha.duracao_s,
        // numeric chega como texto pela Data API.
        custoUsd: linha.custo_usd === null ? null : Number(linha.custo_usd),
      });
    }
    if (data.length < LINHAS_POR_PAGINA) return sessoes;
  }
}

export type FotografiaDoProjeto = {
  pasta: string;
  mapaAtualizado: string | null;
  agora: string[];
  proximos: string[];
  pendencias: string[];
  branch: string | null;
  prs: Array<{ numero: number; titulo: string }>;
  ci: string | null;
  sincronizadoEm: string;
};

export type RegistroDoProjeto = { tipo: 'decisao' | 'historico'; data: string; texto: string };

type LinhaFotografia = {
  pasta: string;
  mapa_atualizado: string | null;
  agora: string[];
  proximos: string[];
  pendencias: string[];
  branch: string | null;
  prs: Array<{ numero: number; titulo: string }>;
  ci: string | null;
  sincronizado_em: string;
};

/** Quantas linhas de decisões e histórico o detalhe do projeto mostra. */
const REGISTROS_NO_DETALHE = 20;

/**
 * Fotografia do PC ligada a um projeto e as linhas mais recentes de decisões e
 * histórico da mesma pasta (RF-36, RF-40). Projeto sem pasta: `null`.
 *
 * @throws {ErroDeSincronia} Se o banco falhar.
 */
export async function lerFotografiaDoProjeto(
  supabase: ClienteSupabase,
  projetoId: string,
): Promise<{ fotografia: FotografiaDoProjeto; registros: RegistroDoProjeto[] } | null> {
  const { data, error } = await supabase
    .from('sinc_projetos')
    .select('pasta, mapa_atualizado, agora, proximos, pendencias, branch, prs, ci, sincronizado_em')
    .eq('projeto_id', projetoId)
    .order('sincronizado_em', { ascending: false })
    .limit(1)
    .maybeSingle<LinhaFotografia>();
  if (error) throw new ErroDeSincronia('ler_fotografia', error.code);
  if (!data) return null;

  const { data: registros, error: erroRegistros } = await supabase
    .from('sinc_registros')
    .select('tipo, data, texto')
    .eq('pasta', data.pasta)
    .order('data', { ascending: false })
    // O lote chega na ordem do arquivo e recebe a mesma hora: só `ordem` desempata o dia.
    .order('ordem', { ascending: false })
    .limit(REGISTROS_NO_DETALHE)
    .returns<RegistroDoProjeto[]>();
  if (erroRegistros) throw new ErroDeSincronia('listar_registros', erroRegistros.code);

  return {
    fotografia: {
      pasta: data.pasta,
      mapaAtualizado: data.mapa_atualizado,
      agora: data.agora,
      proximos: data.proximos,
      pendencias: data.pendencias,
      branch: data.branch,
      prs: data.prs,
      ci: data.ci,
      sincronizadoEm: data.sincronizado_em,
    },
    registros,
  };
}

type LinhaDataDoMapa = { projeto_id: string; mapa_atualizado: string };

/**
 * Data do `Mapa/` mais recente de cada projeto ligado a uma pasta do PC (RN-23).
 *
 * @returns Id do projeto → data `AAAA-MM-DD`. Projeto sem pasta ou sem data fica de fora.
 * @throws {ErroDeSincronia} Se o banco falhar.
 */
export async function lerDatasDoMapa(supabase: ClienteSupabase): Promise<Map<string, string>> {
  const { data, error } = await supabase
    .from('sinc_projetos')
    .select('projeto_id, mapa_atualizado')
    .not('projeto_id', 'is', null)
    .not('mapa_atualizado', 'is', null)
    .returns<LinhaDataDoMapa[]>();
  if (error) throw new ErroDeSincronia('ler_datas_do_mapa', error.code);

  const datas = new Map<string, string>();
  for (const { projeto_id: id, mapa_atualizado: dia } of data) {
    const anterior = datas.get(id);
    if (anterior === undefined || dia > anterior) datas.set(id, dia);
  }
  return datas;
}
