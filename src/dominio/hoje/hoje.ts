import type { FaseProjeto, Prioridade } from '@/dominio/missoes/campos';

/**
 * Regras da tela Hoje (D5, RF-33, RN-23), sem I/O: recebe projetos e tarefas já
 * lidos e devolve as listas da tela. O "hoje" é o dia de São Paulo (RNF-05).
 */

const FUSO = 'America/Sao_Paulo';
/** Janela de "vencendo": de hoje até hoje + 3 dias corridos, inclusive. */
export const DIAS_VENCENDO = 3;
/** Máximo de itens fixados em Hoje, somando projetos e tarefas (o banco também confere). */
export const LIMITE_FIXADOS = 5;
/** Projeto em Desenho ou Desenvolvimento sem mudança (painel ou Mapa) há este tanto de dias está parado. */
export const DIAS_PARADO = 14;
const MS_POR_DIA = 24 * 60 * 60 * 1000;
const FASES_EM_ANDAMENTO: ReadonlySet<FaseProjeto> = new Set(['desenho', 'desenvolvimento']);
const PESO_PRIORIDADE: Readonly<Record<Prioridade, number>> = { alta: 0, media: 1, baixa: 2 };

const FORMATO_DIA = new Intl.DateTimeFormat('en-CA', {
  timeZone: FUSO,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Projeto ou tarefa, no formato que a tela Hoje precisa. */
export type ItemDeHoje = {
  id: string;
  tipo: 'projeto' | 'tarefa';
  titulo: string;
  /** O próprio projeto, ou o projeto da tarefa. */
  projetoId: string;
  projetoNome: string;
  prioridade: Prioridade;
  /** Data `AAAA-MM-DD`, ou `null` sem prazo. */
  prazo: string | null;
  fixado: boolean;
  /** Tarefa feita, ou projeto Pronto, Em produção ou Encerrado. */
  concluido: boolean;
  /** Só em projetos. */
  fase: FaseProjeto | null;
  /** ISO 8601 da última mudança; em projetos, ver `ultimaMudanca`. */
  atualizadoEm: string;
};

export type ListasDeHoje = {
  fixados: ItemDeHoje[];
  atrasados: ItemDeHoje[];
  vencendo: ItemDeHoje[];
  parados: ItemDeHoje[];
};

/**
 * O dia de um instante no fuso de São Paulo.
 *
 * @param instante - Momento qualquer.
 * @returns Data `AAAA-MM-DD`.
 */
export function dataEmSaoPaulo(instante: Date): string {
  return FORMATO_DIA.format(instante);
}

/**
 * Soma dias corridos a uma data de calendário.
 *
 * @param data - Data `AAAA-MM-DD`.
 * @param dias - Dias a somar (pode ser negativo).
 * @returns Data `AAAA-MM-DD`.
 */
export function somarDias(data: string, dias: number): string {
  const instante = new Date(`${data}T00:00:00Z`);
  instante.setUTCDate(instante.getUTCDate() + dias);
  return instante.toISOString().slice(0, 10);
}

/**
 * Última mudança de um projeto (RN-23): a edição no painel ou o dia em que o
 * `Mapa/` foi atualizado no PC, o que for mais novo. A sincronia nunca edita o
 * projeto (D11); sem o Mapa, um projeto tocado só no PC pareceria parado.
 *
 * @param atualizadoEm - ISO 8601 da última edição no painel.
 * @param mapaAtualizado - Data `AAAA-MM-DD` do Mapa, ou `undefined` sem sincronia.
 * @returns ISO 8601 em UTC. O dia do Mapa conta desde a meia-noite de São Paulo.
 */
export function ultimaMudanca(atualizadoEm: string, mapaAtualizado: string | undefined): string {
  const edicao = new Date(atualizadoEm);
  if (mapaAtualizado === undefined) return edicao.toISOString();
  const mapa = new Date(`${mapaAtualizado}T00:00:00-03:00`);
  return (mapa > edicao ? mapa : edicao).toISOString();
}

function porPrioridadeEPrazo(a: ItemDeHoje, b: ItemDeHoje): number {
  const prioridade = PESO_PRIORIDADE[a.prioridade] - PESO_PRIORIDADE[b.prioridade];
  if (prioridade !== 0) return prioridade;
  return porPrazo(a, b);
}

function porPrazo(a: ItemDeHoje, b: ItemDeHoje): number {
  if (a.prazo === b.prazo) return 0;
  if (a.prazo === null) return 1;
  if (b.prazo === null) return -1;
  return a.prazo < b.prazo ? -1 : 1;
}

/**
 * Monta as listas da tela Hoje. Itens concluídos ficam de fora de todas; um
 * item fixado aparece só em "fixados" (sem repetir nos automáticos).
 *
 * @param itens - Projetos e tarefas do usuário.
 * @param agora - Instante de referência.
 * @returns Fixados (prioridade, depois prazo), atrasados e vencendo (por prazo) e parados (mais antigo primeiro).
 */
export function montarHoje(itens: readonly ItemDeHoje[], agora: Date): ListasDeHoje {
  const hoje = dataEmSaoPaulo(agora);
  const limiteVencendo = somarDias(hoje, DIAS_VENCENDO);
  const abertos = itens.filter((item) => !item.concluido);
  const automaticos = abertos.filter((item) => !item.fixado);

  return {
    fixados: abertos.filter((item) => item.fixado).sort(porPrioridadeEPrazo),
    atrasados: automaticos.filter((item) => item.prazo !== null && item.prazo < hoje).sort(porPrazo),
    vencendo: automaticos
      .filter((item) => item.prazo !== null && item.prazo >= hoje && item.prazo <= limiteVencendo)
      .sort((a, b) => porPrazo(a, b) || PESO_PRIORIDADE[a.prioridade] - PESO_PRIORIDADE[b.prioridade]),
    parados: abertos
      .filter(
        (item) =>
          item.tipo === 'projeto' &&
          item.fase !== null &&
          FASES_EM_ANDAMENTO.has(item.fase) &&
          agora.getTime() - new Date(item.atualizadoEm).getTime() >= DIAS_PARADO * MS_POR_DIA,
      )
      .sort((a, b) => a.atualizadoEm.localeCompare(b.atualizadoEm)),
  };
}
