import type { DadosCliente } from '@/dominio/clientes/campos';
import type { criarClienteServidor } from '@/lib/supabase/servidor';

/**
 * Acesso aos Clientes (D6) no Postgres, sempre com a sessão do usuário: o RLS
 * garante que cada consulta só enxerga e altera os clientes do próprio dono.
 * O contato é dado pessoal: este módulo nunca o registra em log.
 */

type ClienteSupabase = Awaited<ReturnType<typeof criarClienteServidor>>;

export type Cliente = DadosCliente & {
  id: string;
  criadoEm: string;
  atualizadoEm: string;
  /** Projetos ligados a este cliente (todas as fases). */
  quantidadeProjetos: number;
};

export type ResumoCliente = { id: string; nome: string };

type LinhaCliente = {
  id: string;
  nome: string;
  empresa: string | null;
  contato: string | null;
  observacoes: string | null;
  criado_em: string;
  atualizado_em: string;
  projetos: Array<{ count: number }>;
};

const COLUNAS_CLIENTE = 'id, nome, empresa, contato, observacoes, criado_em, atualizado_em, projetos(count)';

/** Falha de leitura ou gravação no Supabase; a ação decide a mensagem e o log. */
export class ErroDeCliente extends Error {
  constructor(
    readonly operacao: string,
    readonly codigo: string | undefined,
  ) {
    super(`Falha em ${operacao} (${codigo ?? 'sem código'})`);
    this.name = 'ErroDeCliente';
  }
}

function mapearCliente(linha: LinhaCliente): Cliente {
  return {
    id: linha.id,
    nome: linha.nome,
    empresa: linha.empresa,
    contato: linha.contato,
    observacoes: linha.observacoes,
    criadoEm: linha.criado_em,
    atualizadoEm: linha.atualizado_em,
    quantidadeProjetos: linha.projetos[0]?.count ?? 0,
  };
}

/**
 * Todos os clientes do usuário, em ordem alfabética.
 *
 * @throws {ErroDeCliente} Se a consulta falhar.
 */
export async function listarClientes(supabase: ClienteSupabase): Promise<Cliente[]> {
  const { data, error } = await supabase.from('clientes').select(COLUNAS_CLIENTE).order('nome_normalizado');
  if (error) throw new ErroDeCliente('listar_clientes', error.code);
  return (data as unknown as LinhaCliente[]).map(mapearCliente);
}

/**
 * Um cliente do usuário.
 *
 * @returns O cliente, ou `null` se não existe ou é de outro usuário.
 * @throws {ErroDeCliente} Se a consulta falhar.
 */
export async function obterCliente(supabase: ClienteSupabase, id: string): Promise<Cliente | null> {
  const { data, error } = await supabase.from('clientes').select(COLUNAS_CLIENTE).eq('id', id).maybeSingle();
  if (error) throw new ErroDeCliente('obter_cliente', error.code);
  return data ? mapearCliente(data as unknown as LinhaCliente) : null;
}

/**
 * Id e nome de todos os clientes, em ordem alfabética (seletor do projeto).
 *
 * @throws {ErroDeCliente} Se a consulta falhar.
 */
export async function listarResumoDosClientes(supabase: ClienteSupabase): Promise<ResumoCliente[]> {
  const { data, error } = await supabase.from('clientes').select('id, nome').order('nome_normalizado');
  if (error) throw new ErroDeCliente('listar_resumo_clientes', error.code);
  return data.map(({ id, nome }) => ({ id: id as string, nome: nome as string }));
}

export type ResultadoGravacaoCliente = { ok: true; id: string } | { ok: false; codigo: string | undefined };

/**
 * Cria (`id` nulo) ou edita um cliente. O nome repetido (sem diferença de
 * maiúsculas) volta como `23505` para a ação traduzir.
 *
 * @returns O id gravado, ou o SQLSTATE do erro.
 */
export async function salvarCliente(
  supabase: ClienteSupabase,
  id: string | null,
  dados: DadosCliente,
): Promise<ResultadoGravacaoCliente> {
  const consulta =
    id === null
      ? supabase.from('clientes').insert(dados).select('id').single()
      : supabase.from('clientes').update(dados).eq('id', id).select('id').maybeSingle();
  const { data, error } = await consulta;
  if (error) return { ok: false, codigo: error.code };
  // Edição de um id que não existe (ou é de outro usuário): o RLS filtra, nada volta.
  if (data === null) return { ok: false, codigo: 'P0002' };
  return { ok: true, id: data.id as string };
}

/**
 * Apaga um cliente; os projetos ligados ficam sem cliente (`on delete set null`).
 *
 * @returns `true` se apagou, `false` se não existia.
 * @throws {ErroDeCliente} Se a gravação falhar.
 */
export async function apagarCliente(supabase: ClienteSupabase, id: string): Promise<boolean> {
  const { data, error } = await supabase.from('clientes').delete().eq('id', id).select('id');
  if (error) throw new ErroDeCliente('apagar_cliente', error.code);
  return data.length > 0;
}

export type ProjetoDoCliente = { id: string; nome: string; fase: string };

/**
 * Projetos ligados a um cliente, do editado mais recentemente ao mais antigo.
 *
 * @throws {ErroDeCliente} Se a consulta falhar.
 */
export async function listarProjetosDoCliente(
  supabase: ClienteSupabase,
  clienteId: string,
): Promise<ProjetoDoCliente[]> {
  const { data, error } = await supabase
    .from('projetos')
    .select('id, nome, fase')
    .eq('cliente_id', clienteId)
    .order('atualizado_em', { ascending: false });
  if (error) throw new ErroDeCliente('listar_projetos_do_cliente', error.code);
  return data.map(({ id, nome, fase }) => ({ id: id as string, nome: nome as string, fase: fase as string }));
}
