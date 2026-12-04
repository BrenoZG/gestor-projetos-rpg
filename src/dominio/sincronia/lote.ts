/**
 * Lote de sincronia enviado pelo PC (ADR-0013; RF-36, RF-40): o formato aceito
 * pela rota `POST /api/sincronizar`. Os limites repetem os `CHECK` da migration
 * `sincronia`, para que um lote recusado pelo banco já pare aqui, com 400.
 */
import { z } from 'zod';

/** Corpo máximo do lote (RNF da Fase 2); acima, 413 antes de ler o resto. */
export const LIMITE_LOTE_BYTES = 262_144;

/** Formato da chave: `pts_` + 32 bytes em base64url (43 caracteres). */
export const FORMATO_CHAVE = /^pts_[A-Za-z0-9_-]{43}$/;

const MAX_PROJETOS = 50;
const MAX_AGENTES = 50;
const MAX_SESSOES = 2000;
const MAX_REGISTROS = 5000;
const MAX_ITENS_DA_SECAO = 30;
const MAX_TEXTO_DO_ITEM = 2000;
const MAX_PRS = 30;
const MAX_MODELOS = 10;
/** Um mês em segundos: sessão mais longa que isso é dado corrompido. */
const MAX_DURACAO_S = 2_678_400;

const pasta = z.string().min(1).max(120);
const itensDaSecao = z.array(z.string().max(MAX_TEXTO_DO_ITEM)).max(MAX_ITENS_DA_SECAO);

const esquemaProjeto = z.strictObject({
  pasta,
  mapa_atualizado: z.iso.date().nullable(),
  agora: itensDaSecao,
  proximos: itensDaSecao,
  pendencias: itensDaSecao,
  branch: z.string().max(200).nullable(),
  prs: z
    .array(z.strictObject({ numero: z.number().int().positive(), titulo: z.string().max(300) }))
    .max(MAX_PRS),
  ci: z.string().max(200).nullable(),
});

const esquemaSessao = z
  .strictObject({
    sessao: z.string().regex(/^[A-Za-z0-9-]{1,100}$/),
    pasta,
    inicio: z.iso.datetime({ offset: true }),
    fim: z.iso.datetime({ offset: true }),
    duracao_s: z.number().int().min(0).max(MAX_DURACAO_S),
    custo_usd: z.number().min(0).max(100_000).nullable(),
    modelos: z.array(z.string().min(1).max(40)).max(MAX_MODELOS),
    concluiu: z.boolean(),
  })
  .refine((sessao) => Date.parse(sessao.fim) >= Date.parse(sessao.inicio), {
    message: 'fim antes do início',
  });

const esquemaAgente = z.strictObject({
  nome: z.string().min(1).max(80),
  descricao: z.string().max(1000),
  modelo: z.string().max(40).nullable(),
  esforco: z.string().max(20).nullable(),
});

const esquemaRegistro = z.strictObject({
  pasta,
  tipo: z.enum(['decisao', 'historico']),
  data: z.iso.date(),
  texto: z.string().min(1).max(4000),
});

/** Parte ausente do lote não muda no banco; presente, `projetos` e `agentes` substituem o conjunto. */
export const esquemaLote = z.strictObject({
  projetos: z.array(esquemaProjeto).max(MAX_PROJETOS).optional(),
  sessoes: z.array(esquemaSessao).max(MAX_SESSOES).optional(),
  agentes: z.array(esquemaAgente).max(MAX_AGENTES).optional(),
  registros: z.array(esquemaRegistro).max(MAX_REGISTROS).optional(),
});

export type LoteSincronia = z.infer<typeof esquemaLote>;
