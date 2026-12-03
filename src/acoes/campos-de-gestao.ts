import { z } from 'zod';

import { PRIORIDADES } from '@/dominio/missoes/campos';

/**
 * Validação dos campos de gestão comuns a projetos e tarefas (D5): prioridade
 * e prazo. O `<input type="date">` envia `AAAA-MM-DD`; vazio é "sem prazo".
 */

export const MENSAGENS_GESTAO = {
  prioridade: 'Escolha a prioridade: alta, média ou baixa.',
  prazo: 'Informe uma data válida para o prazo.',
} as const;

/** Faixa aceita: evita ano digitado com um dígito a mais ("20260") ou a menos. */
const ANO_MINIMO = 2000;
const ANO_MAXIMO = 2100;
const FORMATO_DATA = /^\d{4}-\d{2}-\d{2}$/;

const vazioVira =
  <T>(padrao: T) =>
  (valor: unknown) =>
    valor === null || valor === undefined || valor === '' ? padrao : valor;

/**
 * Confere se o texto é um dia que existe no calendário (recusa 31/02).
 *
 * @param valor - Data `AAAA-MM-DD`.
 * @returns `true` se a data existe e o ano está entre 2000 e 2100.
 */
export function ehDataDeCalendario(valor: string): boolean {
  if (!FORMATO_DATA.test(valor)) return false;
  const ano = Number(valor.slice(0, 4));
  if (ano < ANO_MINIMO || ano > ANO_MAXIMO) return false;
  const data = new Date(`${valor}T00:00:00Z`);
  // Mês 13 ou dia 32 dão data inválida, e `toISOString()` de data inválida lança erro.
  if (Number.isNaN(data.getTime())) return false;
  return data.toISOString().slice(0, 10) === valor;
}

/** Prioridade; sem valor, fica Média (o padrão do banco). */
export const esquemaPrioridade = z.preprocess(
  vazioVira('media'),
  z.enum(PRIORIDADES, { error: MENSAGENS_GESTAO.prioridade }),
);

/** Prazo opcional: vazio vira `null`. */
export const esquemaPrazo = z.preprocess(
  vazioVira(null),
  z.string({ error: MENSAGENS_GESTAO.prazo }).refine(ehDataDeCalendario, MENSAGENS_GESTAO.prazo).nullable(),
);
