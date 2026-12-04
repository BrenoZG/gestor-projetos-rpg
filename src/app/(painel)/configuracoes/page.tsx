import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';

import { sair } from '@/acoes/sessao';
import { CabecalhoPagina, CLASSES_PAGINA } from '@/componentes/cabecalho-pagina';
import { ExportarDados } from '@/componentes/configuracoes/exportar-dados';
import { SecaoSincronia } from '@/componentes/configuracoes/secao-sincronia';
import { CarregandoBloco } from '@/componentes/sincronia/carregando-bloco';
import { CLASSES_ACAO_SECUNDARIA } from '@/componentes/tela-sistema';
import { ROTA_AGENTES, ROTA_SESSOES } from '@/dominio/acesso/rotas';

export const metadata: Metadata = { title: 'Configurações' };

/**
 * Configurações: tags, agentes e sessões do PC, backup dos dados, chave de
 * sincronia (RF-35) e saída. No celular, é o destino "Mais" da barra
 * inferior, por isso reúne Tags, Agentes, Sessões e Sair.
 *
 * @returns A página.
 */
export default function PaginaConfiguracoes() {
  return (
    <div className={CLASSES_PAGINA}>
      <CabecalhoPagina
        titulo="Configurações"
        descricao="Tags, backup dos seus dados, sincronia com o PC e sessão."
      />

      <div className="flex max-w-2xl flex-col gap-4">
        <section
          aria-labelledby="titulo-tags"
          className="flex flex-col gap-3 rounded-lg border border-borda bg-superficie p-5"
        >
          <h2 id="titulo-tags" className="font-display text-lg font-bold">
            Tags
          </h2>
          <p className="text-sm text-texto-suave">Renomeie ou apague as tags que você usa nos projetos.</p>
          <Link href="/tags" className={`${CLASSES_ACAO_SECUNDARIA} w-full sm:w-fit`}>
            Gerenciar tags
          </Link>
        </section>

        <section
          aria-labelledby="titulo-pc"
          className="flex flex-col gap-3 rounded-lg border border-borda bg-superficie p-5"
        >
          <h2 id="titulo-pc" className="font-display text-lg font-bold">
            Do PC
          </h2>
          <p className="text-sm text-texto-suave">
            Os agentes e as sessões do Claude Code que o PC envia na sincronia.
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Link href={ROTA_AGENTES} className={`${CLASSES_ACAO_SECUNDARIA} w-full sm:w-fit`}>
              Ver agentes
            </Link>
            <Link href={ROTA_SESSOES} className={`${CLASSES_ACAO_SECUNDARIA} w-full sm:w-fit`}>
              Ver sessões
            </Link>
          </div>
        </section>

        <ExportarDados />

        <Suspense fallback={<CarregandoBloco rotulo="Carregando a sincronia" linhas={3} />}>
          <SecaoSincronia />
        </Suspense>

        <section
          aria-labelledby="titulo-sessao"
          className="flex flex-col gap-3 rounded-lg border border-borda bg-superficie p-5"
        >
          <h2 id="titulo-sessao" className="font-display text-lg font-bold">
            Sessão
          </h2>
          <p className="text-sm text-texto-suave">Sair encerra a sessão em todos os dispositivos.</p>
          <form action={sair}>
            <button type="submit" className={`${CLASSES_ACAO_SECUNDARIA} w-full sm:w-fit`}>
              Sair
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
