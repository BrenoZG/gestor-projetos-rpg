import { describe, expect, it, vi } from 'vitest';

import { obterDadosExportados } from '@/dados/exportacao';

type Cliente = Parameters<typeof obterDadosExportados>[0];

function clienteFalso(resposta: { data: unknown; error: { code: string } | null }) {
  const rpc = vi.fn().mockResolvedValue(resposta);
  return { cliente: { rpc } as unknown as Cliente, rpc };
}

/** O que a `exportar_dados` da migration `painel_v2_gestao` devolve (com `clientes`). */
const DADOS_DO_BANCO = {
  clientes: [{ id: 'c1', nome: 'Loja da Ana' }],
  projetos: [{ id: 'p1', nome: 'Gestor', cliente_id: 'c1' }],
  stacks: [],
  projeto_stacks: [],
  tags: [],
  projeto_tags: [],
  projeto_links: [],
  atualizacoes: [],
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

  it('recusa um banco que ainda tem as tabelas do jogo', async () => {
    const { cliente } = clienteFalso({ data: { ...DADOS_DO_BANCO, eventos_xp: [] }, error: null });
    await expect(obterDadosExportados(cliente)).rejects.toMatchObject({ codigo: 'formato-inesperado' });
  });

  it('recusa uma tabela que o código não conhece, em vez de descartá-la calado', async () => {
    const { cliente } = clienteFalso({ data: { ...DADOS_DO_BANCO, nova_tabela: [] }, error: null });
    await expect(obterDadosExportados(cliente)).rejects.toMatchObject({ codigo: 'formato-inesperado' });
  });
});
