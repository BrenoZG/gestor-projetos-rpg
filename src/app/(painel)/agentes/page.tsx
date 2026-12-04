import type { Metadata } from 'next';
import Link from 'next/link';
import { connection } from 'next/server';
import { Suspense } from 'react';

import { AvisoErro } from '@/componentes/aviso-erro';
import { CabecalhoPagina, CLASSES_PAGINA } from '@/componentes/cabecalho-pagina';
import { CarregandoBloco } from '@/componentes/sincronia/carregando-bloco';
import { CLASSES_ACAO_SECUNDARIA } from '@/componentes/tela-sistema';
import { ErroDeSincronia, listarAgentes, type Agente } from '@/dados/sincronia';
import { ROTA_CONFIGURACOES } from '@/dominio/acesso/rotas';
import { formatarDataHora } from '@/lib/datas';
import { registrarEvento } from '@/lib/log';
import { criarClienteServidor } from '@/lib/supabase/servidor';

export const metadata: Metadata = { title: 'Agentes' };

async function consultar(): Promise<Agente[] | null> {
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
  const agentes = await consultar();
  if (agentes === null) {
    return (
      <AvisoErro titulo="Agentes indisponíveis.">
        Não foi possível carregar os agentes. Recarregue a página em instantes.
      </AvisoErro>
    );
  }
  if (agentes.length === 0) {
    return (
      <div className="flex flex-col items-start gap-3 rounded-lg border border-borda bg-superficie px-6 py-6">
        <p className="text-texto">Nenhum agente sincronizado.</p>
        <p className="max-w-xl text-sm text-texto-suave">
          Os agentes do Claude Code aparecem aqui depois da primeira sincronia do PC.
        </p>
        <Link href={ROTA_CONFIGURACOES} className={CLASSES_ACAO_SECUNDARIA}>
          Configurar a sincronia
        </Link>
      </div>
    );
  }

  return (
    <ul className="grid gap-3 md:grid-cols-2">
      {agentes.map((agente) => (
        <li
          key={agente.nome}
          className="flex flex-col gap-2 rounded-lg border border-borda bg-superficie p-5"
        >
          <h2 className="font-display text-lg font-bold break-words">{agente.nome}</h2>
          <p className="text-sm break-words text-texto-suave">{agente.descricao || 'Sem descrição.'}</p>
          <dl className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
            <div className="flex gap-2">
              <dt className="text-texto-suave">Modelo</dt>
              <dd className="font-mono">{agente.modelo ?? '—'}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="text-texto-suave">Esforço</dt>
              <dd className="font-mono">{agente.esforco ?? '—'}</dd>
            </div>
          </dl>
          <p className="text-xs text-texto-suave">
            Sincronizado em {formatarDataHora(agente.sincronizadoEm)}
          </p>
        </li>
      ))}
    </ul>
  );
}

/**
 * Agentes (RF-39): o que cada agente do PC faz e com qual modelo e esforço
 * roda, como o PC enviou na última sincronia.
 *
 * @returns A página.
 */
export default function PaginaAgentes() {
  return (
    <div className={CLASSES_PAGINA}>
      <CabecalhoPagina titulo="Agentes" descricao="Os agentes do Claude Code no PC, com modelo e esforço." />
      <Suspense fallback={<CarregandoBloco rotulo="Carregando os agentes" linhas={4} />}>
        <ConteudoAgentes />
      </Suspense>
    </div>
  );
}
