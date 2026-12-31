import { describe, expect, it, vi } from 'vitest';

import { lerDatasDoMapa, lerFotografiaDoProjeto } from '@/dados/sincronia';

type Cliente = Parameters<typeof lerDatasDoMapa>[0];
type RespostaBanco = { data: unknown; error: { code: string } | null };

describe('lerDatasDoMapa', () => {
  /** `from('sinc_projetos').select(...).not(...).not(...).returns()`. */
  function clienteFalso(resposta: RespostaBanco) {
    const consulta = { select: vi.fn(), not: vi.fn(), returns: vi.fn().mockResolvedValue(resposta) };
    consulta.select.mockReturnValue(consulta);
    consulta.not.mockReturnValue(consulta);
    return { from: vi.fn().mockReturnValue(consulta) } as unknown as Cliente;
  }

  it('devolve a data mais nova de cada projeto, mesmo com duas pastas ligadas a ele', async () => {
    const cliente = clienteFalso({
      data: [
        { projeto_id: 'p1', mapa_atualizado: '2026-12-20' },
        { projeto_id: 'p1', mapa_atualizado: '2026-12-30' },
        { projeto_id: 'p1', mapa_atualizado: '2026-12-25' },
        { projeto_id: 'p2', mapa_atualizado: '2026-12-01' },
      ],
      error: null,
    });
    await expect(lerDatasDoMapa(cliente)).resolves.toEqual(
      new Map([
        ['p1', '2026-12-30'],
        ['p2', '2026-12-01'],
      ]),
    );
  });

  it('lança ErroDeSincronia com o código do banco quando a consulta falha', async () => {
    const cliente = clienteFalso({ data: null, error: { code: '42501' } });
    await expect(lerDatasDoMapa(cliente)).rejects.toMatchObject({
      name: 'ErroDeSincronia',
      operacao: 'ler_datas_do_mapa',
      codigo: '42501',
    });
  });
});

describe('lerFotografiaDoProjeto', () => {
  it('pede os registros do dia mais novo e, no mesmo dia, do último gravado para o primeiro', async () => {
    const fotografia = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockResolvedValue({ data: { pasta: 'Lucas' }, error: null }),
    };
    const registros = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      returns: vi.fn().mockResolvedValue({ data: [], error: null }),
    };
    const from = vi.fn((tabela: string) => (tabela === 'sinc_projetos' ? fotografia : registros));

    await lerFotografiaDoProjeto({ from } as unknown as Cliente, 'p1');

    expect(registros.order.mock.calls).toEqual([
      ['data', { ascending: false }],
      ['ordem', { ascending: false }],
    ]);
  });
});
