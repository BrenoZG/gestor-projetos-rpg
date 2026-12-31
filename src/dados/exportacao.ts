import { z } from 'zod';

import { TABELAS_EM_LISTA, type DadosExportados, type TabelaEmLista } from '@/dominio/exportacao/arquivo';
import type { criarClienteServidor } from '@/lib/supabase/servidor';

import { ErroDeMissao } from './missoes';

type ClienteSupabase = Awaited<ReturnType<typeof criarClienteServidor>>;

const esquemaRegistro = z.record(z.string(), z.unknown());

const esquemaLista = z.array(esquemaRegistro);
// O `Object.fromEntries` não preserva os nomes das tabelas no tipo.
const tabelasEmLista = Object.fromEntries(TABELAS_EM_LISTA.map((tabela) => [tabela, esquemaLista])) as Record<
  TabelaEmLista,
  typeof esquemaLista
>;

/**
 * Formato devolvido pela `exportar_dados`. Estrito de propósito: uma tabela
 * faltando ou sobrando é erro, porque um backup incompleto ou com uma tabela
 * descartada em silêncio é pior que nenhum. As duas tabelas do jogo vêm juntas
 * ou não vêm (ADR-0012, Fase 3): a versão no ar precisa funcionar antes e depois
 * da migration que as apaga, sem aceitar um backup com só uma delas.
 */
const esquemaDados = z.union([
  z.strictObject({
    personagem: esquemaRegistro.nullable(),
    eventos_xp: esquemaLista,
    ...tabelasEmLista,
  }),
  z.strictObject(tabelasEmLista),
]);

/**
 * Todos os dados do usuário, pela função `exportar_dados`, que devolve um valor
 * só: escapa do corte de linhas da Data API e lê uma foto consistente do banco.
 * O RLS só deixa ler as linhas do próprio dono.
 *
 * @throws {ErroDeMissao} Se a consulta falhar ou o formato não for o esperado.
 */
export async function obterDadosExportados(supabase: ClienteSupabase): Promise<DadosExportados> {
  const { data, error } = await supabase.rpc('exportar_dados');
  if (error) throw new ErroDeMissao('exportar_dados', error.code);
  const resultado = esquemaDados.safeParse(data);
  if (!resultado.success) throw new ErroDeMissao('exportar_dados', 'formato-inesperado');
  return resultado.data;
}
