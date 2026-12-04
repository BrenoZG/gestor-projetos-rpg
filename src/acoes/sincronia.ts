'use server';

import { revalidatePath } from 'next/cache';

import { clienteComSessao } from '@/acoes/checagens';
import type { EstadoChaveSincronia } from '@/acoes/sincronia-estado';
import { ErroDeSincronia, registrarChave, revogarChave } from '@/dados/sincronia';
import { ROTA_CONFIGURACOES, ROTA_INICIAL } from '@/dominio/acesso/rotas';
import { gerarChaveSincronia } from '@/dominio/sincronia/chave';
import { registrarEvento } from '@/lib/log';

/**
 * Server Actions da chave de sincronia (RF-35, ADR-0013). Alcançáveis por POST
 * direto: conferem a sessão antes do banco, e as funções do banco conferem
 * `auth.uid()` de novo. Nenhum log leva a chave nem o hash.
 */

const FALHA: EstadoChaveSincronia = {
  tipo: 'erro',
  mensagem: 'Não foi possível concluir agora. Tente de novo em instantes.',
};

function registrarFalha(erro: unknown): EstadoChaveSincronia {
  if (!(erro instanceof ErroDeSincronia)) throw erro;
  registrarEvento('erro', 'supabase_falhou', {
    operacao: erro.operacao,
    codigo: erro.codigo ?? 'desconhecido',
  });
  return FALHA;
}

/**
 * Gera uma chave nova, guarda só o hash e devolve a chave para ser mostrada uma vez.
 * A chave anterior, se houver, deixa de funcionar.
 *
 * @returns A chave gerada, ou um aviso genérico de falha.
 */
export async function gerarChave(): Promise<EstadoChaveSincronia> {
  const supabase = await clienteComSessao();
  const { chave, hash } = gerarChaveSincronia();
  try {
    await registrarChave(supabase, hash);
  } catch (erro) {
    return registrarFalha(erro);
  }
  registrarEvento('info', 'chave_sincronia_gerada');
  revalidatePath(ROTA_CONFIGURACOES);
  revalidatePath(ROTA_INICIAL);
  return { tipo: 'gerada', chave };
}

/**
 * Revoga a chave ativa: o PC passa a receber 401 no próximo envio.
 *
 * @returns Confirmação, ou um aviso genérico de falha.
 */
export async function revogarChaveAtiva(): Promise<EstadoChaveSincronia> {
  const supabase = await clienteComSessao();
  try {
    await revogarChave(supabase);
  } catch (erro) {
    return registrarFalha(erro);
  }
  registrarEvento('info', 'chave_sincronia_revogada');
  revalidatePath(ROTA_CONFIGURACOES);
  return { tipo: 'revogada' };
}
