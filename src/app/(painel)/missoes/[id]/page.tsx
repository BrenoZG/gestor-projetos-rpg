import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense, type ReactNode } from 'react';

import { excluirMissao } from '@/acoes/missoes';
import { SecaoAtualizacoes } from '@/componentes/atualizacoes/secao-atualizacoes';
import { BotaoFixar } from '@/componentes/hoje/botao-fixar';
import { CarregandoMissao } from '@/componentes/missoes/carregando-missao';
import { ConfirmarExclusao } from '@/componentes/missoes/confirmar-exclusao';
import { CLASSES_CHIP, CLASSES_ROTULO } from '@/componentes/missoes/estilos';
import { JanelaMissao } from '@/componentes/missoes/janela-missao';
import { LinksDaMissao } from '@/componentes/missoes/links-da-missao';
import { EtiquetaPrazo, EtiquetaPrioridade } from '@/componentes/missoes/etiquetas-de-gestao';
import { FaseDaMissao } from '@/componentes/missoes/fase-da-missao';
import { FotografiaDoProjetoNoPc } from '@/componentes/sincronia/fotografia-do-projeto';
import { CLASSES_ACAO_PRINCIPAL } from '@/componentes/tela-sistema';
import type { MissaoDesenvolvimento } from '@/dados/missoes';
import { ROTA_PROJETOS } from '@/dominio/acesso/rotas';
import { FASES_TERMINADAS, ROTULOS_CAPACIDADE, ROTULOS_ESTILO, ROTULOS_TIPO } from '@/dominio/missoes/campos';
import { formatarDataHora } from '@/lib/datas';

import { carregarHistoricoDaMissao } from './carregar-atualizacoes';
import { carregarMissaoDaUrl } from './carregar-missao';

export const metadata: Metadata = { title: 'Projeto' };

function Dado({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className={CLASSES_ROTULO}>{rotulo}</dt>
      <dd className="text-texto">{children}</dd>
    </div>
  );
}

/** RN-04: o que mais sai junto com o projeto, para a confirmação dizer. */
function detalheDaExclusao(quantidadeAtualizacoes: number): string {
  const atualizacoes =
    quantidadeAtualizacoes === 0
      ? ''
      : ` e ${quantidadeAtualizacoes} ${quantidadeAtualizacoes === 1 ? 'tarefa' : 'tarefas'}`;
  return `O projeto, os vínculos com stacks e tags, os links${atualizacoes} serão apagados. Esta ação não pode ser desfeita.`;
}

function ListaDeChips({ id, titulo, itens }: { id: string; titulo: string; itens: readonly string[] }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-2">
      <h3 id={id} className={CLASSES_ROTULO}>
        {titulo}
      </h3>
      <ul className="flex flex-wrap gap-2">
        {itens.map((item) => (
          <li key={item} className={`${CLASSES_CHIP} text-sm text-texto`}>
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Parte técnica (RN-14): só projetos de Software têm. */
function ParteTecnica({ missao }: { missao: MissaoDesenvolvimento }) {
  return (
    <>
      <section aria-labelledby="titulo-tecnica" className="flex flex-col gap-2">
        <h3 id="titulo-tecnica" className={CLASSES_ROTULO}>
          Parte técnica
        </h3>
        <dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-[auto_1fr]">
          <dt className="text-texto-suave">Estilo</dt>
          <dd>{missao.estilo === null ? 'Não informado' : ROTULOS_ESTILO[missao.estilo]}</dd>
          <dt className="text-texto-suave">Capacidades</dt>
          <dd>
            {missao.capacidades.length > 0
              ? missao.capacidades.map((capacidade) => ROTULOS_CAPACIDADE[capacidade]).join(', ')
              : 'Nenhuma'}
          </dd>
        </dl>
      </section>

      {missao.arquitetura !== null && (
        <section aria-labelledby="titulo-estrutura" className="flex flex-col gap-2">
          <h3 id="titulo-estrutura" className={CLASSES_ROTULO}>
            Estrutura e arquitetura
          </h3>
          <pre className="max-h-[32rem] overflow-auto rounded-md border border-borda bg-fundo/70 p-4 font-mono text-sm leading-relaxed whitespace-pre-wrap break-words">
            {missao.arquitetura}
          </pre>
        </section>
      )}
    </>
  );
}

async function DetalheMissao({ params }: { params: Promise<{ id: string }> }) {
  const missao = await carregarMissaoDaUrl(params);
  const historico = await carregarHistoricoDaMissao(missao.id);
  const desenvolvimento = missao.tipo === 'dev';

  return (
    <article className="flex flex-col gap-7">
      <header className="flex flex-col gap-3">
        <h2 className="font-display text-2xl font-bold break-words">{missao.nome}</h2>
        <p className="flex flex-wrap items-center gap-2 text-sm text-texto-suave">
          <span>{ROTULOS_TIPO[missao.tipo]}</span>
          {missao.clienteNome && (
            <>
              <span aria-hidden="true">·</span>
              <span>Cliente: {missao.clienteNome}</span>
            </>
          )}
          <EtiquetaPrioridade prioridade={missao.prioridade} />
          <EtiquetaPrazo prazo={missao.prazo} />
        </p>
      </header>

      <section aria-labelledby="titulo-gestao" className="flex flex-col gap-4">
        <h3 id="titulo-gestao" className="sr-only">
          Fase e foco
        </h3>
        <div className="flex flex-wrap items-end gap-4">
          <div className="w-full sm:w-64">
            <FaseDaMissao id={missao.id} nome={missao.nome} fase={missao.fase} />
          </div>
          {/* Projeto terminado não entra em Hoje: o banco soltaria em silêncio (RN-21). */}
          {!FASES_TERMINADAS.has(missao.fase) && (
            <BotaoFixar tipo="projeto" id={missao.id} nome={missao.nome} fixado={missao.fixadoHoje} />
          )}
        </div>
      </section>

      <section aria-labelledby="titulo-descricao" className="flex flex-col gap-2">
        <h3 id="titulo-descricao" className={CLASSES_ROTULO}>
          Descrição
        </h3>
        <p className="leading-relaxed whitespace-pre-line break-words">{missao.descricao}</p>
      </section>

      {missao.stacks.length > 0 && (
        <ListaDeChips
          id="titulo-stacks"
          titulo={desenvolvimento ? 'Stacks' : 'Ferramentas'}
          itens={missao.stacks}
        />
      )}
      {missao.tags.length > 0 && <ListaDeChips id="titulo-tags" titulo="Tags" itens={missao.tags} />}
      <LinksDaMissao links={missao.links} />

      {missao.tipo === 'dev' && <ParteTecnica missao={missao} />}

      <dl className="grid gap-4 border-t border-borda pt-6 sm:grid-cols-2">
        <Dado rotulo="Criado em">{formatarDataHora(missao.criadoEm)}</Dado>
        <Dado rotulo="Última edição">{formatarDataHora(missao.atualizadoEm)}</Dado>
        <Dado rotulo="Fase mudou em">{formatarDataHora(missao.faseAlteradaEm)}</Dado>
        <Dado rotulo="Conclusão">{formatarDataHora(missao.concluidoEm)}</Dado>
      </dl>

      <FotografiaDoProjetoNoPc projetoId={missao.id} />

      <SecaoAtualizacoes
        projetoId={missao.id}
        atualizacoes={historico.atualizacoes}
        missoes={historico.missoes}
        falhouAoCarregar={historico.falhou}
      />

      <div className="flex flex-wrap gap-3 border-t border-borda pt-6">
        <Link href={`/missoes/${missao.id}/editar`} className={CLASSES_ACAO_PRINCIPAL}>
          Editar projeto
        </Link>
        <ConfirmarExclusao
          pergunta={`Excluir o projeto “${missao.nome}”?`}
          detalhe={detalheDaExclusao(historico.atualizacoes.length)}
          rotuloConfirmar="Excluir projeto"
          acao={excluirMissao.bind(null, missao.id)}
        />
      </div>
    </article>
  );
}

/**
 * Detalhe de um projeto: fase, foco de hoje, campos, datas (fuso de São
 * Paulo), o que o PC sincronizou da pasta (RF-36, RF-40), as tarefas e as
 * ações de editar e excluir.
 *
 * @param props - `params.id` do projeto.
 * @returns Página de detalhe.
 */
export default function PaginaMissao({ params }: PageProps<'/missoes/[id]'>) {
  return (
    <JanelaMissao titulo="Projeto" voltarPara={ROTA_PROJETOS} textoVoltar="Projetos">
      <Suspense fallback={<CarregandoMissao />}>
        <DetalheMissao params={params} />
      </Suspense>
    </JanelaMissao>
  );
}
