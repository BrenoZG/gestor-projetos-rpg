import type { Metadata } from 'next';
import Link from 'next/link';
import { connection } from 'next/server';
import { Suspense } from 'react';

import { CartaoAgente } from '@/componentes/agentes/cartao-agente';
import { AvisoErro } from '@/componentes/aviso-erro';
import { CabecalhoPagina, CLASSES_PAGINA } from '@/componentes/cabecalho-pagina';
import { CarregandoBloco } from '@/componentes/sincronia/carregando-bloco';
import { CLASSES_ACAO_SECUNDARIA } from '@/componentes/tela-sistema';
import { ErroDeSincronia, listarAgentes } from '@/dados/sincronia';
import { ROTA_CONFIGURACOES } from '@/dominio/acesso/rotas';
import { montarEquipe, type AgenteSincronizado } from '@/dominio/agentes/equipe';
import { registrarEvento } from '@/lib/log';
import { criarClienteServidor } from '@/lib/supabase/servidor';

export const metadata: Metadata = { title: 'Agentes' };

async function consultar(): Promise<AgenteSincronizado[] | null> {
  await connection();
  try {
    return await listarAgentes(await criarClienteServidor());
  } catch (erro) {
    if (!(erro instanceof ErroDeSincronia)) throw erro;
    registrarEvento('erro', 'supabase_falhou', {
      operacao: erro.operacao,
      codigo: erro.codigo ?? 'desconhecido',
    });
    return null;
  }
}

async function ConteudoAgentes() {
  const sincronizados = await consultar();
  const equipe = montarEquipe(sincronizados ?? []);

  return (
    <div className="flex flex-col gap-4">
      {sincronizados === null ? (
        <AvisoErro titulo="Modelo e esforço indisponíveis.">
          Não foi possível carregar os dados da sincronia. Recarregue a página em instantes.
        </AvisoErro>
      ) : null}
      {sincronizados?.length === 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-borda bg-superficie px-5 py-4">
          <p className="max-w-xl text-sm text-texto-suave">
            O modelo e o esforço de cada agente aparecem depois da primeira sincronia do PC.
          </p>
          <Link href={ROTA_CONFIGURACOES} className={CLASSES_ACAO_SECUNDARIA}>
            Configurar a sincronia
          </Link>
        </div>
      ) : null}
      <ul className="grid gap-3 xl:grid-cols-2">
        {equipe.map((membro) => (
          <CartaoAgente key={membro.nome} membro={membro} />
        ))}
      </ul>
    </div>
  );
}

/**
 * Agentes (RF-39, RF-41): a equipe com o boneco de cada um, o que faz e com
 * qual modelo e esforço roda. O catálogo aparece mesmo sem sincronia.
 *
 * @returns A página.
 */
export default function PaginaAgentes() {
  return (
    <div className={CLASSES_PAGINA}>
      <CabecalhoPagina
        titulo="Agentes"
        descricao="A equipe de agentes do PC: o que cada um busca, o que faz e com qual modelo roda."
      />
      <Suspense fallback={<CarregandoBloco rotulo="Carregando os agentes" linhas={4} />}>
        <ConteudoAgentes />
      </Suspense>
    </div>
  );
}
