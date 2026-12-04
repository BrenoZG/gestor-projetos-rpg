import type { Metadata } from 'next';
import Link from 'next/link';
import { connection } from 'next/server';
import { Suspense } from 'react';

import { AvisoErro } from '@/componentes/aviso-erro';
import { CabecalhoPagina, CLASSES_PAGINA } from '@/componentes/cabecalho-pagina';
import { CarregandoBloco } from '@/componentes/sincronia/carregando-bloco';
import { CLASSES_ACAO_SECUNDARIA } from '@/componentes/tela-sistema';
import { ErroDeSincronia, listarSessoesDesde, type Sessao } from '@/dados/sincronia';
import { ROTA_CONFIGURACOES } from '@/dominio/acesso/rotas';
import { formatarDuracao, somarSessoesPorMes, type LinhaDoMes } from '@/dominio/sincronia/sessoes';
import { registrarEvento } from '@/lib/log';
import { criarClienteServidor } from '@/lib/supabase/servidor';

export const metadata: Metadata = { title: 'Sessões' };

/** Período mostrado: os últimos 12 meses (o banco guarda tudo). */
const MESES_NA_TELA = 12;

const NOME_DO_MES = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const DOLAR = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'USD' });

function nomeDoMes(mes: string): string {
  const nome = NOME_DO_MES.format(new Date(`${mes}-15T12:00:00Z`));
  return nome.charAt(0).toUpperCase() + nome.slice(1);
}

function inicioDoPeriodo(agora: Date): string {
  const inicio = new Date(agora);
  inicio.setUTCMonth(inicio.getUTCMonth() - MESES_NA_TELA);
  return inicio.toISOString();
}

async function consultar(): Promise<Sessao[] | null> {
  await connection();
  try {
    return await listarSessoesDesde(await criarClienteServidor(), inicioDoPeriodo(new Date()));
  } catch (erro) {
    if (!(erro instanceof ErroDeSincronia)) throw erro;
    registrarEvento('erro', 'supabase_falhou', {
      operacao: erro.operacao,
      codigo: erro.codigo ?? 'desconhecido',
    });
    return null;
  }
}

function Custo({ linha }: { linha: Pick<LinhaDoMes, 'custoUsd' | 'semPreco'> }) {
  return (
    <>
      {DOLAR.format(linha.custoUsd)}
      {linha.semPreco > 0 ? (
        <span className="block text-xs text-texto-suave">+ {linha.semPreco} sem preço conhecido</span>
      ) : null}
    </>
  );
}

async function ConteudoSessoes() {
  const sessoes = await consultar();
  if (sessoes === null) {
    return (
      <AvisoErro titulo="Sessões indisponíveis.">
        Não foi possível carregar as sessões. Recarregue a página em instantes.
      </AvisoErro>
    );
  }
  const meses = somarSessoesPorMes(sessoes);
  if (meses.length === 0) {
    return (
      <div className="flex flex-col items-start gap-3 rounded-lg border border-borda bg-superficie px-6 py-6">
        <p className="text-texto">Nenhuma sessão nos últimos {MESES_NA_TELA} meses.</p>
        <p className="max-w-xl text-sm text-texto-suave">
          As sessões do Claude Code aparecem aqui, com duração e custo estimado, depois da sincronia do PC.
        </p>
        <Link href={ROTA_CONFIGURACOES} className={CLASSES_ACAO_SECUNDARIA}>
          Configurar a sincronia
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      {meses.map(({ mes, linhas, total }) => (
        <section key={mes} aria-labelledby={`mes-${mes}`} className="flex flex-col gap-3">
          <h2 id={`mes-${mes}`} className="font-display text-lg font-bold">
            {nomeDoMes(mes)}
          </h2>
          {/* A tabela rola na horizontal só dentro do próprio bloco (RNF-03). */}
          <div className="overflow-x-auto rounded-lg border border-borda">
            <table className="w-full min-w-[32rem] text-left text-sm">
              <caption className="sr-only">
                Sessões de {nomeDoMes(mes)} por projeto: quantidade, duração e custo estimado em dólar.
              </caption>
              <thead className="bg-superficie text-texto-suave">
                <tr>
                  <th scope="col" className="px-4 py-3 font-normal">
                    Projeto
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-normal">
                    Sessões
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-normal">
                    Duração
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-normal">
                    Custo estimado
                  </th>
                </tr>
              </thead>
              <tbody>
                {linhas.map((linha) => (
                  <tr key={linha.pasta} className="border-t border-borda">
                    <th scope="row" className="px-4 py-3 font-normal break-words">
                      {linha.pasta}
                    </th>
                    <td className="px-4 py-3 text-right tabular-nums">{linha.sessoes}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{formatarDuracao(linha.minutos)}</td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      <Custo linha={linha} />
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t border-borda-forte font-semibold">
                <tr>
                  <th scope="row" className="px-4 py-3">
                    Total do mês
                  </th>
                  <td className="px-4 py-3 text-right tabular-nums">{total.sessoes}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatarDuracao(total.minutos)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    <Custo linha={total} />
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>
      ))}
    </div>
  );
}

/**
 * Sessões (RF-39): duração e custo estimado das sessões do Claude Code,
 * somados por projeto e por mês no fuso de São Paulo.
 *
 * @returns A página.
 */
export default function PaginaSessoes() {
  return (
    <div className={CLASSES_PAGINA}>
      <CabecalhoPagina
        titulo="Sessões"
        descricao="Tempo e custo estimado das sessões do Claude Code, por projeto e por mês."
      />
      <Suspense fallback={<CarregandoBloco rotulo="Carregando as sessões" linhas={4} />}>
        <ConteudoSessoes />
      </Suspense>
    </div>
  );
}
