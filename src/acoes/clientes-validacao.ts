import 'server-only';
import { z } from 'zod';

import type { CampoCliente, ErrosCliente } from '@/acoes/clientes-estado';
import { LIMITES_CLIENTE, type DadosCliente } from '@/dominio/clientes/campos';

/**
 * Validação do formulário de Cliente (D6), na fronteira (Server Actions). Os
 * limites são os mesmos dos `CHECK`s do banco. Só roda no servidor.
 */

export type ResultadoValidacaoCliente =
  { ok: true; dados: DadosCliente } | { ok: false; erros: ErrosCliente };

const { nome, empresa, contato, observacoes } = LIMITES_CLIENTE;

export const MENSAGENS_CLIENTE = {
  nome: `O nome precisa ter de ${nome.minimo} a ${nome.maximo} caracteres.`,
  nomeRepetido: 'Já existe um cliente com esse nome.',
  empresa: `A empresa aceita até ${empresa.maximo} caracteres.`,
  contato: `O contato precisa ter de ${contato.minimo} a ${contato.maximo} caracteres.`,
  observacoes: `As observações aceitam até ${observacoes.maximo} caracteres.`,
} as const;

/** Campo ausente chega como `null`/`undefined`; vira texto vazio. */
const texto = (esquema: z.ZodType) => z.preprocess((valor) => valor ?? '', esquema);

/** Texto opcional: sem nada depois do `trim`, vira `null`. */
const opcional = (maximo: number, mensagem: string, minimo = 1) =>
  texto(
    z
      .string({ error: mensagem })
      .trim()
      .transform((valor) => (valor === '' ? null : valor))
      .refine((valor) => valor === null || (valor.length >= minimo && valor.length <= maximo), mensagem),
  );

const esquemaCliente = z.object({
  nome: texto(
    z
      .string({ error: MENSAGENS_CLIENTE.nome })
      .trim()
      .min(nome.minimo, MENSAGENS_CLIENTE.nome)
      .max(nome.maximo, MENSAGENS_CLIENTE.nome),
  ),
  empresa: opcional(empresa.maximo, MENSAGENS_CLIENTE.empresa),
  contato: opcional(contato.maximo, MENSAGENS_CLIENTE.contato, contato.minimo),
  observacoes: opcional(observacoes.maximo, MENSAGENS_CLIENTE.observacoes),
});

/**
 * Valida e limpa os campos do formulário de Cliente.
 *
 * @param entrada - Valores do formulário.
 * @returns Os dados prontos para gravar, ou a primeira mensagem de erro de cada campo.
 */
export function validarFormularioCliente(entrada: Record<string, unknown>): ResultadoValidacaoCliente {
  const resultado = esquemaCliente.safeParse(entrada);
  if (resultado.success) return { ok: true, dados: resultado.data as DadosCliente };

  const erros: ErrosCliente = {};
  for (const problema of resultado.error.issues) {
    const campo = problema.path[0] as CampoCliente;
    erros[campo] ??= problema.message;
  }
  return { ok: false, erros };
}

/**
 * Traduz o código de erro do Postgres em mensagem para o usuário, sem expor detalhes.
 *
 * @param codigo - SQLSTATE devolvido pelo Supabase.
 * @returns Campo afetado (ou `null` para aviso geral) e a mensagem.
 */
export function mensagemDoErroDoCliente(codigo: string | undefined): {
  campo: CampoCliente | null;
  mensagem: string;
} {
  switch (codigo) {
    case '23505':
      return { campo: 'nome', mensagem: MENSAGENS_CLIENTE.nomeRepetido };
    case 'P0002':
      return { campo: null, mensagem: 'Este cliente não existe mais.' };
    case '23514':
      return { campo: null, mensagem: 'Algum campo está fora das regras. Revise e tente de novo.' };
    default:
      return { campo: null, mensagem: 'Não foi possível salvar agora. Tente de novo em instantes.' };
  }
}
