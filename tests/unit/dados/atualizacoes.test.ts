import { describe, expect, it, vi } from 'vitest';

import { criarAtualizacao, mapearAtualizacao, mudarStatusDaAtualizacao } from '@/dados/atualizacoes';

const LINHA = {
  id: '00000000-0000-4000-8000-0000000000a1',
  projeto_id: '00000000-0000-4000-8000-000000000001',
  titulo: 'Corrige o login',
  descricao: 'Detalhes',
  status: 'concluido',
  prioridade: 'alta',
  prazo: '2026-12-05',
  fixado_hoje: false,
  concluido_em: '2026-10-27T12:00:00+00:00',
  criado_em: '2026-10-26T12:00:00+00:00',
  atualizado_em: '2026-10-27T12:00:00+00:00',
  projetos: { nome: 'Gestor' },
};

describe('mapearAtualizacao', () => {
  it('converte a linha do banco para o formato das telas, com o nome do projeto e a gestão', () => {
    expect(mapearAtualizacao(LINHA)).toEqual({
      id: LINHA.id,
      projetoId: LINHA.projeto_id,
      nomeMissao: 'Gestor',
      titulo: 'Corrige o login',
      descricao: 'Detalhes',
      status: 'concluido',
      prioridade: 'alta',
      prazo: '2026-12-05',
      fixadoHoje: false,
      concluidoEm: '2026-10-27T12:00:00+00:00',
      criadoEm: '2026-10-26T12:00:00+00:00',
      atualizadoEm: '2026-10-27T12:00:00+00:00',
    });
  });

  it('aceita o projeto embutido como lista (formato alternativo do PostgREST)', () => {
    expect(mapearAtualizacao({ ...LINHA, projetos: [{ nome: 'Gestor' }] }).nomeMissao).toBe('Gestor');
  });

  it('recusa status desconhecido vindo do banco', () => {
    expect(() => mapearAtualizacao({ ...LINHA, status: 'arquivado' })).toThrow(
      'Status de Atualização desconhecido',
    );
  });

  it('recusa prioridade desconhecida vinda do banco', () => {
    expect(() => mapearAtualizacao({ ...LINHA, prioridade: 'urgente' })).toThrow('Prioridade desconhecida');
  });
});

describe('criarAtualizacao', () => {
  function clienteFalso(resposta: { data: unknown; error: { code: string } | null }) {
    const insert = vi.fn(() => ({ select: () => ({ single: () => Promise.resolve(resposta) }) }));
    const from = vi.fn(() => ({ insert }));
    return { cliente: { from } as unknown as Parameters<typeof criarAtualizacao>[0], from, insert };
  }

  const DADOS = {
    projetoId: LINHA.projeto_id,
    titulo: 'Corrige o login',
    descricao: 'Detalhes',
    prioridade: 'baixa',
    prazo: null,
  } as const;

  it('cria direto na tabela (sem XP), com prioridade e prazo', async () => {
    const { cliente, from, insert } = clienteFalso({ data: { id: 'nova' }, error: null });
    await expect(criarAtualizacao(cliente, DADOS)).resolves.toEqual({ ok: true, id: 'nova' });
    expect(from).toHaveBeenCalledWith('atualizacoes');
    expect(insert).toHaveBeenCalledWith({
      projeto_id: LINHA.projeto_id,
      titulo: 'Corrige o login',
      descricao: 'Detalhes',
      prioridade: 'baixa',
      prazo: null,
    });
  });

  it('devolve o código do erro do banco para a tela traduzir', async () => {
    const { cliente } = clienteFalso({ data: null, error: { code: '42501' } });
    await expect(criarAtualizacao(cliente, DADOS)).resolves.toEqual({ ok: false, codigo: '42501' });
  });
});

describe('mudarStatusDaAtualizacao', () => {
  it('muda o status pela tabela, só se for diferente, e lança ErroDeMissao se o banco falhar', async () => {
    const update = vi.fn();
    const neq = vi.fn();
    const from = vi.fn(() => ({
      update: (valores: unknown) => (
        update(valores),
        {
          eq: () => ({
            neq: (...args: unknown[]) => (
              neq(...args),
              { select: () => Promise.resolve({ data: null, error: { code: '23514' } }) }
            ),
          }),
        }
      ),
    }));
    const cliente = { from } as unknown as Parameters<typeof mudarStatusDaAtualizacao>[0];
    await expect(mudarStatusDaAtualizacao(cliente, 'a1', 'concluido')).rejects.toMatchObject({
      name: 'ErroDeMissao',
      operacao: 'mudar_status_atualizacao',
      codigo: '23514',
    });
    expect(from).toHaveBeenCalledWith('atualizacoes');
    expect(update).toHaveBeenCalledWith({ status: 'concluido' });
    expect(neq).toHaveBeenCalledWith('status', 'concluido');
  });
});
