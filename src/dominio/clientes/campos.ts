/**
 * Campos do Cliente (D6, RF-32, RN-22). Os mesmos limites estão nos `CHECK`s da
 * migration `painel_v2_gestao`. O contato é dado pessoal: nunca vai para log, e
 * a lista mostra só a versão mascarada.
 */

export const LIMITES_CLIENTE = {
  nome: { minimo: 2, maximo: 120 },
  empresa: { maximo: 120 },
  contato: { minimo: 3, maximo: 254 },
  observacoes: { maximo: 1000 },
} as const;

const DIGITOS_VISIVEIS_TELEFONE = 4;
const MASCARA = '••••';

/**
 * Esconde a maior parte de um contato para exibir em lista.
 *
 * @param contato - E-mail ou telefone, ou `null`.
 * @returns E-mail como `a***@dominio`, telefone com só os 4 últimos dígitos, `••••` se curto demais; `null` sem contato.
 */
export function mascararContato(contato: string | null): string | null {
  if (contato === null) return null;
  const arroba = contato.indexOf('@');
  if (arroba > 0) return `${contato[0]}***${contato.slice(arroba)}`;
  const digitos = contato.replace(/\D/g, '');
  if (digitos.length <= DIGITOS_VISIVEIS_TELEFONE) return MASCARA;
  return `${MASCARA} ${digitos.slice(-DIGITOS_VISIVEIS_TELEFONE)}`;
}

/** Campos que o dono preenche; os opcionais vêm `null` quando vazios. */
export type DadosCliente = {
  nome: string;
  empresa: string | null;
  contato: string | null;
  observacoes: string | null;
};
