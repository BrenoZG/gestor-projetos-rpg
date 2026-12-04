import { afterEach, describe, expect, it, vi } from 'vitest';

import { responderExport } from '@/app/api/exportar/responder';

type Cliente = Parameters<typeof responderExport>[0];

const AGORA = new Date('2026-10-31T23:30:00.000Z');

const DADOS = {
  personagem: { classe: 'guerreiro_backend' },
  clientes: [{ id: 'c1', nome: 'Loja da Ana', contato: 'ana@loja.example' }],
  projetos: [{ id: 'p1', nome: 'Projeto secreto' }],
  stacks: [],
  projeto_stacks: [],
  tags: [],
  projeto_tags: [],
  projeto_links: [],
  atualizacoes: [{ id: 'a1' }, { id: 'a2' }],
  eventos_xp: [],
  sinc_projetos: [],
  sinc_sessoes: [],
  sinc_agentes: [],
  sinc_registros: [],
};

function clienteFalso({
  logado = true,
  resposta = { data: DADOS as unknown, error: null as { code: string } | null },
} = {}) {
  const getClaims = vi
    .fn()
    .mockResolvedValue(
      logado ? { data: { claims: { sub: 'u1' } }, error: null } : { data: null, error: { message: 'x' } },
    );
  const rpc = vi.fn().mockResolvedValue(resposta);
  return { cliente: { auth: { getClaims }, rpc } as unknown as Cliente, rpc };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('responderExport', () => {
  it('entrega o arquivo para baixar, sem cache', async () => {
    vi.spyOn(console, 'info').mockImplementation(() => {});
    const { cliente } = clienteFalso();

    const resposta = await responderExport(cliente, AGORA);

    expect(resposta.status).toBe(200);
    expect(resposta.headers.get('Content-Type')).toBe('application/json; charset=utf-8');
    expect(resposta.headers.get('Content-Disposition')).toBe(
      'attachment; filename="painel-trabalho-gestao-2026-10-31.json"',
    );
    expect(resposta.headers.get('Cache-Control')).toBe('no-store');
    expect(await resposta.json()).toEqual({
      formato: 'gestor-projetos-rpg/export',
      versao_formato: 3,
      exportado_em: '2026-10-31T23:30:00.000Z',
      dados: DADOS,
    });
  });

  it('registra contagens e tamanho, nunca o conteúdo', async () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => {});
    const { cliente } = clienteFalso();

    const resposta = await responderExport(cliente, AGORA);
    const tamanho = (await resposta.arrayBuffer()).byteLength;

    expect(info).toHaveBeenCalledOnce();
    const linha = String(info.mock.calls[0]?.[0]);
    expect(JSON.parse(linha)).toMatchObject({
      evento: 'exportacao_dados',
      clientes: 1,
      projetos: 1,
      atualizacoes: 2,
      eventos_xp: 0,
      sinc_projetos: 0,
      sinc_sessoes: 0,
      sinc_agentes: 0,
      sinc_registros: 0,
      bytes: tamanho,
    });
    expect(linha).not.toContain('Projeto secreto');
    // RN-22: o contato do cliente é dado pessoal e nunca vai para o log.
    expect(linha).not.toContain('ana@loja.example');
  });

  it('avisa no log quando o arquivo se aproxima do limite de resposta da Vercel (4,5 MB)', async () => {
    vi.spyOn(console, 'info').mockImplementation(() => {});
    const aviso = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const grande = { ...DADOS, projetos: [{ id: 'p1', arquitetura: 'x'.repeat(3_600_000) }] };
    const { cliente } = clienteFalso({ resposta: { data: grande, error: null } });

    const resposta = await responderExport(cliente, AGORA);

    expect(resposta.status).toBe(200);
    expect(aviso).toHaveBeenCalledOnce();
    expect(JSON.parse(String(aviso.mock.calls[0]?.[0]))).toMatchObject({
      evento: 'exportacao_perto_do_limite',
      limite_bytes: 4_500_000,
    });
  });

  it('não avisa com o arquivo pequeno', async () => {
    vi.spyOn(console, 'info').mockImplementation(() => {});
    const aviso = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { cliente } = clienteFalso();

    await responderExport(cliente, AGORA);

    expect(aviso).not.toHaveBeenCalled();
  });

  it('sem sessão, responde 401 sem ler o banco', async () => {
    const { cliente, rpc } = clienteFalso({ logado: false });

    const resposta = await responderExport(cliente, AGORA);

    expect(resposta.status).toBe(401);
    expect(await resposta.json()).toEqual({ erro: 'sem-sessao' });
    expect(rpc).not.toHaveBeenCalled();
  });

  it('com o banco fora, responde 500 genérico e registra só o código', async () => {
    const erro = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { cliente } = clienteFalso({ resposta: { data: null, error: { code: '57014' } } });

    const resposta = await responderExport(cliente, AGORA);

    expect(resposta.status).toBe(500);
    expect(resposta.headers.get('Content-Disposition')).toBeNull();
    expect(await resposta.json()).toEqual({ erro: 'falha-ao-exportar' });
    expect(JSON.parse(String(erro.mock.calls[0]?.[0]))).toMatchObject({
      evento: 'exportacao_falhou',
      codigo: '57014',
    });
  });
});
