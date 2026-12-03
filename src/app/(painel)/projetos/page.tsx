import { headers } from 'next/headers';
import Link from 'next/link';
import { connection } from 'next/server';
import { Suspense } from 'react';

import { CabecalhoPagina, CLASSES_PAGINA } from '@/componentes/cabecalho-pagina';
import { atraso, COLUNAS } from '@/componentes/missoes/colunas';
import { QuadroMissoes } from '@/componentes/missoes/quadro-missoes';
import { CLASSES_ACAO_PRINCIPAL } from '@/componentes/tela-sistema';
import { ErroDeMissao, listarMissoes, type Missao } from '@/dados/missoes';
import { dataEmSaoPaulo } from '@/dominio/hoje/hoje';
import { FASES_TERMINADAS } from '@/dominio/missoes/campos';
import { registrarEvento } from '@/lib/log';
import { extrairNonce } from '@/lib/seguranca/csp';
import { criarClienteServidor } from '@/lib/supabase/servidor';

/**
 * Quadro dos projetos por fase (D3), com os números que dizem como está o
 * trabalho: em andamento, no ar, atrasados e pausados.
 */

async function carregarMissoes(): Promise<Missao[]> {
  await connection();
  try {
    return await listarMissoes(await criarClienteServidor());
  } catch (erro) {
    if (!(erro instanceof ErroDeMissao)) throw erro;
    registrarEvento('erro', 'supabase_falhou', {
      operacao: erro.operacao,
      codigo: erro.codigo ?? 'desconhecido',
    });
    throw new Error('Não foi possível carregar os projetos.');
  }
}

/** Nonce da CSP desta requisição (o proxy o grava no cabeçalho da requisição). */
async function lerNonce(): Promise<string | undefined> {
  return extrairNonce((await headers()).get('content-security-policy'));
}

function Estatisticas({ missoes }: { missoes: readonly Missao[] }) {
  const hoje = dataEmSaoPaulo(new Date());
  const contar = (filtro: (missao: Missao) => boolean) => String(missoes.filter(filtro).length);
  const itens = [
    {
      rotulo: 'Em andamento',
      valor: contar(({ fase }) => fase === 'desenho' || fase === 'desenvolvimento'),
    },
    { rotulo: 'Em produção', valor: contar(({ fase }) => fase === 'em_producao') },
    {
      rotulo: 'Atrasados',
      valor: contar(({ fase, prazo }) => prazo !== null && prazo < hoje && !FASES_TERMINADAS.has(fase)),
    },
    { rotulo: 'Pausados', valor: contar(({ fase }) => fase === 'pausado') },
  ];
  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {itens.map((item, indice) => (
        <div
          key={item.rotulo}
          className={`entrada-suave ${atraso(indice)} flex flex-col gap-1 rounded-lg border border-borda bg-superficie px-4 py-3`}
        >
          <dt className="text-sm text-texto-suave">{item.rotulo}</dt>
          <dd className="font-display text-2xl font-bold tabular-nums">{item.valor}</dd>
        </div>
      ))}
    </dl>
  );
}

async function ConteudoQuadro() {
  const [missoes, nonce] = await Promise.all([carregarMissoes(), lerNonce()]);
  return (
    <>
      <Estatisticas missoes={missoes} />
      <QuadroMissoes missoes={missoes} nonce={nonce} />
    </>
  );
}

function QuadroCarregando() {
  return (
    <div role="status" aria-label="Carregando os projetos" className="flex flex-1 gap-4 overflow-hidden">
      {COLUNAS.map((coluna) => (
        <div
          key={coluna.id}
          className="min-h-80 w-72 shrink-0 animate-pulse rounded-lg border border-borda bg-superficie/60 motion-reduce:animate-none"
        />
      ))}
    </div>
  );
}

/**
 * Quadro de Missões (RF-02): estatísticas, filtros, as três colunas de status
 * com arrasto (ou a visão Lista) e o atalho para cadastrar.
 *
 * @returns Tela inicial do jogo.
 */
export default function PaginaProjetos() {
  return (
    <div className={CLASSES_PAGINA}>
      <CabecalhoPagina
        titulo="Projetos"
        descricao="Tudo o que você faz, por fase: da ideia ao que está no ar."
        acao={
          <Link href="/missoes/nova" className={`${CLASSES_ACAO_PRINCIPAL} gap-2`}>
            <span aria-hidden="true">+</span> Novo projeto
          </Link>
        }
      />

      <Suspense fallback={<QuadroCarregando />}>
        <ConteudoQuadro />
      </Suspense>
    </div>
  );
}
