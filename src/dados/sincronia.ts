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
