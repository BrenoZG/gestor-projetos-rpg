import { esquemaLote, FORMATO_CHAVE, LIMITE_LOTE_BYTES, type LoteSincronia } from '@/dominio/sincronia/lote';
import { registrarEvento } from '@/lib/log';

/** Respostas de `receber_sincronia` (migration `sincronia`). */
const RESULTADOS_DO_BANCO = ['ok', 'nao-autorizado', 'excesso', 'lote-grande', 'lote-invalido'] as const;
export type ResultadoDoBanco = (typeof RESULTADOS_DO_BANCO)[number];

/** Grava o lote pela chave; lança erro se o banco falhar. */
export type ReceberNoBanco = (chave: string, lote: LoteSincronia) => Promise<ResultadoDoBanco>;

const SEM_CACHE = { 'Cache-Control': 'no-store' } as const;
const PREFIXO_BEARER = 'Bearer ';

/** Corpo e status de cada desfecho: nenhum traz detalhe (RNF da rota). */
const RESPOSTAS = {
  ok: { status: 200, corpo: { status: 'ok' } },
  'nao-autorizado': { status: 401, corpo: { erro: 'nao-autorizado' } },
  excesso: { status: 429, corpo: { erro: 'excesso' } },
  'lote-grande': { status: 413, corpo: { erro: 'lote-grande' } },
  'lote-invalido': { status: 400, corpo: { erro: 'lote-invalido' } },
  falha: { status: 500, corpo: { erro: 'falha' } },
} as const satisfies Record<ResultadoDoBanco | 'falha', { status: number; corpo: object }>;

type Desfecho = keyof typeof RESPOSTAS;

function responder(desfecho: Desfecho): Response {
  const { status, corpo } = RESPOSTAS[desfecho];
  return Response.json(corpo, { status, headers: SEM_CACHE });
}

/** Confere se o texto é uma das respostas conhecidas do banco. */
export function ehResultadoDoBanco(valor: unknown): valor is ResultadoDoBanco {
  return typeof valor === 'string' && (RESULTADOS_DO_BANCO as readonly string[]).includes(valor);
}

function extrairChave(requisicao: Request): string | null {
  const cabecalho = requisicao.headers.get('authorization');
  if (!cabecalho?.startsWith(PREFIXO_BEARER)) return null;
  const chave = cabecalho.slice(PREFIXO_BEARER.length);
  return FORMATO_CHAVE.test(chave) ? chave : null;
}

/**
 * Lê o corpo em pedaços e para assim que passar do limite: um corpo enorme sem
 * `Content-Length` não chega inteiro à memória.
 *
 * @returns O texto do corpo, ou `null` se passou do limite.
 */
async function lerCorpoLimitado(requisicao: Request, limite: number): Promise<string | null> {
  if (!requisicao.body) return '';
  const leitor = requisicao.body.getReader();
  const pedacos: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await leitor.read();
    if (done) break;
    total += value.byteLength;
    if (total > limite) {
      await leitor.cancel();
      return null;
    }
    pedacos.push(value);
  }
  return new TextDecoder().decode(Buffer.concat(pedacos));
}

function lerJson(texto: string): unknown {
  try {
    return JSON.parse(texto);
  } catch {
    return undefined;
  }
}

/**
 * Resposta do `POST /api/sincronizar` (ADR-0013), separada da rota para ser
 * testada com um banco falso.
 *
 * A ordem barra o abuso antes do trabalho: chave no formato, tamanho declarado,
 * tamanho lido, JSON, formato do lote, e só então o banco, que confere o hash e
 * o limite por hora. O log leva só o desfecho e contagens, nunca a chave nem o lote.
 *
 * @param requisicao - Requisição do PC, com `Authorization: Bearer <chave>`.
 * @param receberNoBanco - Chama `receber_sincronia`.
 * @returns 200, 400, 401, 413, 429 ou 500, sempre sem detalhe.
 */
export async function responderSincronia(
  requisicao: Request,
  receberNoBanco: ReceberNoBanco,
): Promise<Response> {
  const chave = extrairChave(requisicao);
  if (!chave) {
    registrarEvento('aviso', 'sincronia_recusada', { motivo: 'nao-autorizado' });
    return responder('nao-autorizado');
  }

  const declarado = Number(requisicao.headers.get('content-length') ?? '0');
  const corpo = declarado > LIMITE_LOTE_BYTES ? null : await lerCorpoLimitado(requisicao, LIMITE_LOTE_BYTES);
  if (corpo === null) {
    registrarEvento('aviso', 'sincronia_recusada', { motivo: 'lote-grande' });
    return responder('lote-grande');
  }

  const validado = esquemaLote.safeParse(lerJson(corpo));
  if (!validado.success) {
    registrarEvento('aviso', 'sincronia_recusada', { motivo: 'lote-invalido' });
    return responder('lote-invalido');
  }

  try {
    const resultado = await receberNoBanco(chave, validado.data);
    const lote = validado.data;
    registrarEvento(resultado === 'ok' ? 'info' : 'aviso', 'sincronia_recebida', {
      resultado,
      projetos: lote.projetos?.length ?? 0,
      sessoes: lote.sessoes?.length ?? 0,
      agentes: lote.agentes?.length ?? 0,
      registros: lote.registros?.length ?? 0,
      bytes: Buffer.byteLength(corpo),
    });
    return responder(resultado);
  } catch (erro) {
    registrarEvento('erro', 'sincronia_falhou', {
      causa: erro instanceof Error ? erro.message : 'desconhecida',
    });
    return responder('falha');
  }
}
