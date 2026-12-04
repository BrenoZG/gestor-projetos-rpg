import { createClient } from '@supabase/supabase-js';

import { lerAmbientePublico } from '@/lib/ambiente';

import { ehResultadoDoBanco, responderSincronia, type ReceberNoBanco } from './responder';

/** Prazo do banco; o PC desiste em 20 s (RNF da Fase 2). */
const PRAZO_DO_BANCO_MS = 15_000;

/**
 * Recebe o lote de sincronia do PC (ADR-0013). Pública no proxy: quem
 * autentica é a chave, conferida pela função `receber_sincronia`.
 *
 * Usa um cliente sem sessão (papel `anon`), que só executa
 * `verificar_saude` e `receber_sincronia`; nenhuma tabela é alcançável por ele.
 */
export async function POST(requisicao: Request): Promise<Response> {
  const { NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY } = lerAmbientePublico();
  const supabase = createClient(NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });

  const receberNoBanco: ReceberNoBanco = async (chave, lote) => {
    const { data, error } = await supabase
      .rpc('receber_sincronia', { p_chave: chave, p_lote: lote })
      .abortSignal(AbortSignal.timeout(PRAZO_DO_BANCO_MS));
    if (error) throw new Error(`receber_sincronia falhou: ${error.code}`);
    if (!ehResultadoDoBanco(data)) throw new Error('receber_sincronia: resposta desconhecida');
    return data;
  };

  return responderSincronia(requisicao, receberNoBanco);
}
