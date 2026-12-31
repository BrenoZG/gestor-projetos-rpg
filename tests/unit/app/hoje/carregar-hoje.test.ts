import { beforeEach, describe, expect, it, vi } from 'vitest';

import { carregarHoje } from '@/app/(painel)/carregar-hoje';
import { listarAtualizacoesAbertas } from '@/dados/atualizacoes';
import { ErroDeMissao, listarMissoes, type Missao } from '@/dados/missoes';
import { ErroDeSincronia, lerDatasDoMapa } from '@/dados/sincronia';
import { registrarEvento } from '@/lib/log';

vi.mock('next/server', () => ({ connection: vi.fn() }));
vi.mock('@/lib/supabase/servidor', () => ({ criarClienteServidor: vi.fn().mockResolvedValue({}) }));
vi.mock('@/lib/log', () => ({ registrarEvento: vi.fn() }));
vi.mock('@/dados/atualizacoes', () => ({ listarAtualizacoesAbertas: vi.fn() }));
vi.mock('@/dados/missoes', async (original) => ({
  ...(await original<typeof import('@/dados/missoes')>()),
  listarMissoes: vi.fn(),
}));
vi.mock('@/dados/sincronia', async (original) => ({
  ...(await original<typeof import('@/dados/sincronia')>()),
  lerDatasDoMapa: vi.fn(),
}));

/** Projeto em Desenvolvimento, editado no painel há muito mais de 14 dias. */
const PROJETO = {
  id: 'p1',
  nome: 'Lucas',
  prioridade: 'media',
  prazo: null,
  fixadoHoje: false,
  fase: 'desenvolvimento',
  atualizadoEm: '2026-01-01T12:00:00+00:00',
} as Missao;

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(listarMissoes).mockResolvedValue([PROJETO]);
  vi.mocked(listarAtualizacoesAbertas).mockResolvedValue([]);
});

describe('carregarHoje', () => {
  it('não chama de parado o projeto com o Mapa atualizado no PC', async () => {
    const ontem = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    vi.mocked(lerDatasDoMapa).mockResolvedValue(new Map([['p1', ontem]]));
    expect((await carregarHoje())?.parados).toEqual([]);
  });

  it('chama de parado o projeto sem edição e sem Mapa recente', async () => {
    vi.mocked(lerDatasDoMapa).mockResolvedValue(new Map([['p1', '2026-02-01']]));
    expect((await carregarHoje())?.parados.map(({ id }) => id)).toEqual(['p1']);
  });

  it('mostra Hoje mesmo se a leitura da sincronia falhar, e registra o erro', async () => {
    vi.mocked(lerDatasDoMapa).mockRejectedValue(new ErroDeSincronia('ler_datas_do_mapa', '42501'));
    expect((await carregarHoje())?.parados.map(({ id }) => id)).toEqual(['p1']);
    expect(registrarEvento).toHaveBeenCalledWith('erro', 'supabase_falhou', {
      operacao: 'ler_datas_do_mapa',
      codigo: '42501',
    });
  });

  it('devolve null quando os projetos não carregam', async () => {
    vi.mocked(lerDatasDoMapa).mockResolvedValue(new Map());
    vi.mocked(listarMissoes).mockRejectedValue(new ErroDeMissao('listar', '57014'));
    expect(await carregarHoje()).toBeNull();
  });
});
