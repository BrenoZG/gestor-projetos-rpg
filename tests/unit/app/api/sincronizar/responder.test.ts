import { afterEach, describe, expect, it, vi } from 'vitest';

import { responderSincronia, type ReceberNoBanco } from '@/app/api/sincronizar/responder';
import { LIMITE_LOTE_BYTES } from '@/dominio/sincronia/lote';

/** Chave de teste no formato certo, sem valor real (o repositório é público). */
const CHAVE = `pts_${'a'.repeat(43)}`;

const LOTE_VALIDO = {
  projetos: [
    {
      pasta: 'Content Creator',
      mapa_atualizado: '2026-12-04',
      agora: ['Episódio 6 em edição'],
      proximos: [],
      pendencias: ['Aprovar roteiro'],
      branch: 'main',
      prs: [{ numero: 7, titulo: 'feat: vinheta' }],
      ci: 'ok',
    },
  ],
  sessoes: [
    {
      sessao: '1f2e3d4c-0000-4000-8000-000000000001',
      pasta: 'Content Creator',
      inicio: '2026-11-10T13:00:00Z',
      fim: '2026-11-10T13:10:00Z',
      duracao_s: 600,
      custo_usd: 1,
      modelos: ['claude-sonnet-5-5'],
      concluiu: true,
    },
  ],
  agentes: [{ nome: 'verificador', descricao: 'Confere', modelo: 'sonnet', esforco: 'medium' }],
  registros: [{ pasta: 'Content Creator', tipo: 'decisao', data: '2026-12-04', texto: '2026-12-04 | x | y' }],
};

function requisicao(
  corpo: string,
  cabecalhos: Record<string, string> = { authorization: `Bearer ${CHAVE}` },
) {
  return new Request('http://localhost/api/sincronizar', {
    method: 'POST',
    body: corpo,
    headers: cabecalhos,
  });
}

function bancoQueResponde(resultado: Awaited<ReturnType<ReceberNoBanco>>) {
  return vi.fn<ReceberNoBanco>().mockResolvedValue(resultado);
}

afterEach(() => vi.restoreAllMocks());

describe('responderSincronia', () => {
  it('grava um lote válido e responde 200 sem cache', async () => {
    vi.spyOn(console, 'info').mockImplementation(() => {});
    const banco = bancoQueResponde('ok');

    const resposta = await responderSincronia(requisicao(JSON.stringify(LOTE_VALIDO)), banco);

    expect(resposta.status).toBe(200);
    expect(await resposta.json()).toEqual({ status: 'ok' });
    expect(resposta.headers.get('cache-control')).toBe('no-store');
    expect(banco).toHaveBeenCalledWith(CHAVE, LOTE_VALIDO);
  });

  it.each([
    ['sem cabeçalho', {}],
    ['sem Bearer', { authorization: CHAVE }],
    ['chave fora do formato', { authorization: 'Bearer pts_curta' }],
  ])('recusa %s com 401 sem chamar o banco', async (_caso, cabecalhos) => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const banco = bancoQueResponde('ok');

    const resposta = await responderSincronia(requisicao('{}', cabecalhos), banco);

    expect(resposta.status).toBe(401);
    expect(await resposta.json()).toEqual({ erro: 'nao-autorizado' });
    expect(banco).not.toHaveBeenCalled();
  });

  it('recusa com 413 o corpo declarado acima de 256 KB sem lê-lo', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const banco = bancoQueResponde('ok');
    const req = requisicao('{}', {
      authorization: `Bearer ${CHAVE}`,
      'content-length': String(LIMITE_LOTE_BYTES + 1),
    });

    const resposta = await responderSincronia(req, banco);

    expect(resposta.status).toBe(413);
    expect(banco).not.toHaveBeenCalled();
  });

  it('recusa com 413 o corpo real acima de 256 KB, mesmo sem Content-Length', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const banco = bancoQueResponde('ok');
    const grande = JSON.stringify({ registros: [{ texto: 'x'.repeat(LIMITE_LOTE_BYTES) }] });

    const resposta = await responderSincronia(requisicao(grande), banco);

    expect(resposta.status).toBe(413);
    expect(banco).not.toHaveBeenCalled();
  });

  it.each([
    ['JSON quebrado', '{"projetos": ['],
    ['chave desconhecida', JSON.stringify({ outra: [] })],
    ['campo a mais', JSON.stringify({ agentes: [{ ...LOTE_VALIDO.agentes[0], senha: 'x' }] })],
    [
      'fim antes do início',
      JSON.stringify({ sessoes: [{ ...LOTE_VALIDO.sessoes[0], fim: '2026-11-10T12:00:00Z' }] }),
    ],
    [
      'tipo de registro fora da lista',
      JSON.stringify({ registros: [{ ...LOTE_VALIDO.registros[0], tipo: 'outro' }] }),
    ],
    [
      'mais de 50 agentes',
      JSON.stringify({ agentes: Array.from({ length: 51 }, () => LOTE_VALIDO.agentes[0]) }),
    ],
  ])('recusa %s com 400 sem chamar o banco', async (_caso, corpo) => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const banco = bancoQueResponde('ok');

    const resposta = await responderSincronia(requisicao(corpo), banco);

    expect(resposta.status).toBe(400);
    expect(await resposta.json()).toEqual({ erro: 'lote-invalido' });
    expect(banco).not.toHaveBeenCalled();
  });

  it.each([
    ['nao-autorizado', 401],
    ['excesso', 429],
    ['lote-grande', 413],
    ['lote-invalido', 400],
  ] as const)('traduz a resposta %s do banco em %i', async (resultado, status) => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});

    const resposta = await responderSincronia(
      requisicao(JSON.stringify(LOTE_VALIDO)),
      bancoQueResponde(resultado),
    );

    expect(resposta.status).toBe(status);
    expect(Object.keys(await resposta.json())).toEqual(['erro']);
  });

  it('responde 500 genérico quando o banco falha, e o log não leva a chave nem o lote', async () => {
    const erro = vi.spyOn(console, 'error').mockImplementation(() => {});
    const banco = vi.fn<ReceberNoBanco>().mockRejectedValue(new Error('receber_sincronia falhou: 57014'));

    const resposta = await responderSincronia(requisicao(JSON.stringify(LOTE_VALIDO)), banco);

    expect(resposta.status).toBe(500);
    expect(await resposta.json()).toEqual({ erro: 'falha' });
    const linha = String(erro.mock.calls[0]?.[0]);
    expect(linha).toContain('sincronia_falhou');
    expect(linha).not.toContain(CHAVE);
    expect(linha).not.toContain('Content Creator');
  });

  it('registra só contagens e tamanho quando grava', async () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => {});

    await responderSincronia(requisicao(JSON.stringify(LOTE_VALIDO)), bancoQueResponde('ok'));

    const linha = JSON.parse(String(info.mock.calls[0]?.[0]));
    expect(linha).toMatchObject({
      evento: 'sincronia_recebida',
      projetos: 1,
      sessoes: 1,
      agentes: 1,
      registros: 1,
    });
    expect(JSON.stringify(linha)).not.toContain('Episódio');
  });
});
