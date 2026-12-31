import { describe, expect, it, vi } from 'vitest';

import { obterDadosExportados } from '@/dados/exportacao';

type Cliente = Parameters<typeof obterDadosExportados>[0];

function clienteFalso(resposta: { data: unknown; error: { code: string } | null }) {
  const rpc = vi.fn().mockResolvedValue(resposta);
  return { cliente: { rpc } as unknown as Cliente, rpc };
}

/** O que a `exportar_dados` da migration `painel_v2_gestao` devolve (com `clientes`). */
const DADOS_DO_BANCO = {
  personagem: { classe: 'guerreiro_backend', nivel_maximo: 3 },
  clientes: [{ id: 'c1', nome: 'Loja da Ana' }],
  projetos: [{ id: 'p1', nome: 'Gestor', cliente_id: 'c1' }],
  stacks: [],
  projeto_stacks: [],
  tags: [],
  projeto_tags: [],
  projeto_links: [],
  atualizacoes: [],
  eventos_xp: [{ id: 'e1', xp: 10 }],
  sinc_projetos: [{ pasta: 'P' }],
  sinc_sessoes: [],
  sinc_agentes: [],
  sinc_registros: [],
};

describe('obterDadosExportados', () => {
  it('lê todos os dados pela exportar_dados, num valor só', async () => {
    const { cliente, rpc } = clienteFalso({ data: DADOS_DO_BANCO, error: null });
    await expect(obterDadosExportados(cliente)).resolves.toEqual(DADOS_DO_BANCO);
    expect(rpc).toHaveBeenCalledWith('exportar_dados');
  });

  it('aceita usuário sem personagem', async () => {
    const { cliente } = clienteFalso({ data: { ...DADOS_DO_BANCO, personagem: null }, error: null });
    await expect(obterDadosExportados(cliente)).resolves.toMatchObject({ personagem: null });
  });

  it('aceita o banco sem as tabelas do jogo, que saem na contração (Fase 3)', async () => {
    const { personagem: _p, eventos_xp: _e, ...semJogo } = DADOS_DO_BANCO;
    const { cliente } = clienteFalso({ data: semJogo, error: null });
    await expect(obterDadosExportados(cliente)).resolves.toEqual(semJogo);
  });

  it.each(['personagem', 'eventos_xp'])(
    'recusa o banco que devolve o jogo pela metade (sem %s)',
    async (chave) => {
      const pelaMetade = Object.fromEntries(
        Object.entries(DADOS_DO_BANCO).filter(([nome]) => nome !== chave),
      );
      const { cliente } = clienteFalso({ data: pelaMetade, error: null });
      await expect(obterDadosExportados(cliente)).rejects.toMatchObject({ codigo: 'formato-inesperado' });
    },
  );

  it('recusa dado do jogo fora do formato', async () => {
    const { cliente } = clienteFalso({ data: { ...DADOS_DO_BANCO, eventos_xp: 'x' }, error: null });
    await expect(obterDadosExportados(cliente)).rejects.toMatchObject({ codigo: 'formato-inesperado' });
  });

  it('lança ErroDeMissao, só com o código, quando o banco falha', async () => {
    const { cliente } = clienteFalso({ data: null, error: { code: '57014' } });
    await expect(obterDadosExportados(cliente)).rejects.toMatchObject({
      name: 'ErroDeMissao',
      operacao: 'exportar_dados',
      codigo: '57014',
    });
  });

  it('recusa um export sem uma das tabelas: o backup não sai incompleto', async () => {
    const { atualizacoes: _, ...semTarefas } = DADOS_DO_BANCO;
    const { cliente } = clienteFalso({ data: semTarefas, error: null });
    await expect(obterDadosExportados(cliente)).rejects.toMatchObject({
      name: 'ErroDeMissao',
      codigo: 'formato-inesperado',
    });
  });

  it('recusa o retrato de um banco sem a migration do Painel v2 (sem clientes)', async () => {
    const { clientes: _, ...bancoDaV1 } = DADOS_DO_BANCO;
    const { cliente } = clienteFalso({ data: bancoDaV1, error: null });
    await expect(obterDadosExportados(cliente)).rejects.toMatchObject({ codigo: 'formato-inesperado' });
  });

  it('recusa uma tabela que o código não conhece, em vez de descartá-la calado', async () => {
    const { cliente } = clienteFalso({ data: { ...DADOS_DO_BANCO, nova_tabela: [] }, error: null });
    await expect(obterDadosExportados(cliente)).rejects.toMatchObject({ codigo: 'formato-inesperado' });
  });
});
