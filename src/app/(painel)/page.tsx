import type { Metadata } from 'next';
import Link from 'next/link';
import { connection } from 'next/server';
import { Suspense } from 'react';

import { AvisoErro } from '@/componentes/aviso-erro';
import { CabecalhoPagina, CLASSES_PAGINA } from '@/componentes/cabecalho-pagina';
import { BotaoFixar } from '@/componentes/hoje/botao-fixar';
import { CarregandoMissao } from '@/componentes/missoes/carregando-missao';
import { EtiquetaPrazo, EtiquetaPrioridade } from '@/componentes/missoes/etiquetas-de-gestao';
import { AvisoSincronia } from '@/componentes/sincronia/aviso-sincronia';
import { CarregandoBloco } from '@/componentes/sincronia/carregando-bloco';
import { CLASSES_ACAO_SECUNDARIA } from '@/componentes/tela-sistema';
import { ROTA_PROJETOS } from '@/dominio/acesso/rotas';
import { DIAS_PARADO, DIAS_VENCENDO, LIMITE_FIXADOS, type ItemDeHoje } from '@/dominio/hoje/hoje';
import { ROTULOS_FASE } from '@/dominio/missoes/campos';

import { carregarHoje } from './carregar-hoje';

export const metadata: Metadata = { title: 'Hoje' };

const DATA_POR_EXTENSO = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

function CartaoDeHoje({ item, fixavel }: { item: ItemDeHoje; fixavel: boolean }) {
  const contexto =
    item.tipo === 'projeto'
      ? `Projeto${item.fase ? ` · ${ROTULOS_FASE[item.fase]}` : ''}`
      : `Tarefa · ${item.projetoNome}`;
  return (
    <li className="flex flex-col gap-3 rounded-lg border border-borda bg-superficie p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 flex-col gap-1.5">
        <Link
          href={`/missoes/${item.projetoId}`}
          className="w-fit font-display text-base font-bold break-words underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento"
        >
          {item.titulo}
        </Link>
        <p className="text-sm break-words text-texto-suave">{contexto}</p>
        <p className="flex flex-wrap gap-2">
          <EtiquetaPrioridade prioridade={item.prioridade} />
          <EtiquetaPrazo prazo={item.prazo} />
        </p>
      </div>
      {fixavel && <BotaoFixar tipo={item.tipo} id={item.id} nome={item.titulo} fixado={item.fixado} />}
    </li>
  );
}

function Secao({
  id,
  titulo,
  explicacao,
  itens,
  vazio,
  fixavel = true,
}: {
  id: string;
  titulo: string;
  explicacao: string;
  itens: readonly ItemDeHoje[];
  vazio: string;
  fixavel?: boolean;
}) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <div className="flex flex-col gap-0.5">
        <h2 id={id} className="font-display text-xl font-bold">
          {titulo} <span className="font-normal text-texto-suave tabular-nums">· {itens.length}</span>
        </h2>
        <p className="text-sm text-texto-suave">{explicacao}</p>
      </div>
      {itens.length === 0 ? (
        <p className="rounded-lg border border-dashed border-borda-campo px-4 py-5 text-sm text-texto-suave">
          {vazio}
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {itens.map((item) => (
            <CartaoDeHoje key={`${item.tipo}-${item.id}`} item={item} fixavel={fixavel} />
          ))}
        </ul>
      )}
    </section>
  );
}

async function ConteudoHoje() {
  const listas = await carregarHoje();
  if (listas === null) {
    return (
      <AvisoErro titulo="Hoje indisponível.">
        Não foi possível carregar seus projetos e tarefas. Recarregue a página em instantes.
      </AvisoErro>
    );
  }
  const { fixados, atrasados, vencendo, parados } = listas;
  const nadaPendente = fixados.length + atrasados.length + vencendo.length + parados.length === 0;

  return (
    <div className="flex flex-col gap-10">
      {nadaPendente && (
        <div className="flex flex-col items-start gap-3 rounded-lg border border-borda bg-superficie px-6 py-6">
          <p className="text-texto">Nada pedindo atenção hoje.</p>
          <p className="max-w-xl text-sm text-texto-suave">
            Fixe até {LIMITE_FIXADOS} projetos ou tarefas para montar o seu foco, ou dê prazo aos itens para
            eles aparecerem aqui quando vencerem.
          </p>
          <Link href={ROTA_PROJETOS} className={CLASSES_ACAO_SECUNDARIA}>
            Ver projetos
          </Link>
        </div>
      )}
      <Secao
        id="hoje-fixados"
        titulo="Foco do dia"
        explicacao={`O que você escolheu fazer: ${fixados.length} de ${LIMITE_FIXADOS}.`}
        itens={fixados}
        vazio="Nenhum item fixado. Use “Fixar em Hoje” num projeto ou tarefa."
      />
      <Secao
        id="hoje-atrasados"
        titulo="Atrasados"
        explicacao="Prazo já passou."
        itens={atrasados}
        vazio="Nenhum item atrasado."
      />
      <Secao
        id="hoje-vencendo"
        titulo="Vencendo"
        explicacao={`Prazo hoje ou nos próximos ${DIAS_VENCENDO} dias.`}
        itens={vencendo}
        vazio={`Nenhum prazo nos próximos ${DIAS_VENCENDO} dias.`}
      />
      <Secao
        id="hoje-parados"
        titulo="Parados"
        explicacao={`Projetos em andamento sem mudança, no painel ou no PC, há ${DIAS_PARADO} dias ou mais.`}
        itens={parados}
        vazio="Nenhum projeto parado."
      />
    </div>
  );
}

/**
 * Hoje (D5): a tela inicial. Junta o foco escolhido (até 5 fixados), o que
 * está atrasado, o que vence em 3 dias e os projetos parados, no fuso de São Paulo.
 *
 * @returns A página.
 */
export default async function PaginaHoje() {
  // O dia vem do relógio: só na requisição real, nunca num render prévio.
  await connection();
  const agora = new Date();
  const data = DATA_POR_EXTENSO.format(agora);
  return (
    <div className={CLASSES_PAGINA}>
      <CabecalhoPagina titulo="Hoje" descricao={data.charAt(0).toUpperCase() + data.slice(1)} />
      <Suspense fallback={<CarregandoBloco rotulo="Carregando a última sincronia" linhas={1} />}>
        <AvisoSincronia agora={agora} />
      </Suspense>
      <Suspense fallback={<CarregandoMissao />}>
        <ConteudoHoje />
      </Suspense>
    </div>
  );
}
