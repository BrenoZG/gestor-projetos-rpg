import 'server-only';

import { connection } from 'next/server';

import { AvisoErro } from '@/componentes/aviso-erro';
import { ErroDeSincronia, lerEstadoDaChave, type EstadoDaChave } from '@/dados/sincronia';
import { formatarDataHora } from '@/lib/datas';
import { registrarEvento } from '@/lib/log';
import { criarClienteServidor } from '@/lib/supabase/servidor';

import { ChaveSincronia } from './chave-sincronia';

function descreverSituacao({ ativa }: EstadoDaChave): string {
  if (!ativa) return 'Nenhuma chave ativa: o PC não consegue enviar.';
  const uso = ativa.ultimoUsoEm
    ? `último envio em ${formatarDataHora(ativa.ultimoUsoEm)}`
    : 'ainda sem envio';
  return `Chave ativa desde ${formatarDataHora(ativa.criadaEm)}; ${uso}.`;
}

/**
 * Lê a situação da chave no servidor e entrega ao componente interativo.
 * Falha do banco vira aviso genérico; o log leva só a operação e o código.
 */
export async function SecaoSincronia() {
  // Dado do usuário: renderiza na requisição. Sem isso, o cliente do Supabase
  // roda na pré-renderização e o Next interrompe a leitura (cacheComponents).
  await connection();
  let estado: EstadoDaChave;
  try {
    estado = await lerEstadoDaChave(await criarClienteServidor());
  } catch (erro) {
    if (!(erro instanceof ErroDeSincronia)) throw erro;
    registrarEvento('erro', 'supabase_falhou', {
      operacao: erro.operacao,
      codigo: erro.codigo ?? 'desconhecido',
    });
    return (
      <AvisoErro titulo="Sincronia indisponível.">
        Não foi possível ler a chave de sincronia. Recarregue a página em instantes.
      </AvisoErro>
    );
  }
  return <ChaveSincronia temChaveAtiva={estado.ativa !== null} situacao={descreverSituacao(estado)} />;
}
