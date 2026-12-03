import { describe, expect, it, vi } from 'vitest';

import { fixarEmHoje, mapearMissao, mudarColuna, mudarFaseDaMissao, salvarMissao } from '@/dados/missoes';
import type { DadosMissao } from '@/dominio/missoes/campos';

const LINHA = {
  id: '00000000-0000-4000-8000-000000000001',
  tipo: 'dev',
  nome: 'Gestor',
  descricao: 'Ideias num lugar só',
  arquitetura: 'Monolito Next.js',
  estilo_arquitetural: 'monolito',
  capacidades: ['autenticacao', 'ci_cd'],
  fase: 'desenvolvimento',
  prioridade: 'alta',
  prazo: '2026-12-10',
  fixado_hoje: true,
  cliente_id: '00000000-0000-4000-8000-0000000000c1',
  fase_alterada_em: '2026-10-25T12:00:00+00:00',
  concluido_em: null,
  criado_em: '2026-10-24T12:00:00+00:00',
  atualizado_em: '2026-10-25T12:00:00+00:00',
  clientes: { nome: 'Loja da Ana' },
  projeto_stacks: [{ stacks: { nome: 'Supabase' } }, { stacks: { nome: 'Next.js' } }],
  projeto_tags: [],
  projeto_links: [],
};

const LINHA_CONTEUDO = {
  ...LINHA,
  id: '00000000-0000-4000-8000-000000000002',
  tipo: 'conteudo',
  nome: 'Canal no YouTube',
  arquitetura: null,
  estilo_arquitetural: null,
  capacidades: [],
  fase: 'ideia',
  prioridade: 'media',
  prazo: null,
  fixado_hoje: false,
  cliente_id: null,
  clientes: null,
  projeto_stacks: [{ stacks: { nome: 'Canva' } }],
};

describe('mapearMissao', () => {
  it('converte a linha do banco para o formato das telas, com cliente, gestão e stacks em ordem', () => {
    expect(mapearMissao(LINHA)).toEqual({
      id: LINHA.id,
      tipo: 'dev',
      nome: 'Gestor',
      descricao: 'Ideias num lugar só',
      arquitetura: 'Monolito Next.js',
      estilo: 'monolito',
      capacidades: ['autenticacao', 'ci_cd'],
      fase: 'desenvolvimento',
      prioridade: 'alta',
      prazo: '2026-12-10',
      fixadoHoje: true,
      clienteId: LINHA.cliente_id,
      clienteNome: 'Loja da Ana',
      stacks: ['Next.js', 'Supabase'],
      tags: [],
      links: [],
      faseAlteradaEm: '2026-10-25T12:00:00+00:00',
      concluidoEm: null,
      criadoEm: '2026-10-24T12:00:00+00:00',
      atualizadoEm: '2026-10-25T12:00:00+00:00',
    });
  });

  it('converte um projeto de Conteúdo sem cliente e sem campos técnicos (RN-15)', () => {
    expect(mapearMissao(LINHA_CONTEUDO)).toEqual({
      id: LINHA_CONTEUDO.id,
      tipo: 'conteudo',
      nome: 'Canal no YouTube',
      descricao: 'Ideias num lugar só',
      fase: 'ideia',
      prioridade: 'media',
      prazo: null,
      fixadoHoje: false,
      clienteId: null,
      clienteNome: null,
      stacks: ['Canva'],
      tags: [],
      links: [],
      faseAlteradaEm: '2026-10-25T12:00:00+00:00',
      concluidoEm: null,
      criadoEm: '2026-10-24T12:00:00+00:00',
      atualizadoEm: '2026-10-25T12:00:00+00:00',
    });
  });

  it('aceita o cliente embutido como lista (formato alternativo do PostgREST)', () => {
    expect(mapearMissao({ ...LINHA, clientes: [{ nome: 'Loja da Ana' }] }).clienteNome).toBe('Loja da Ana');
  });

  it('aceita Software sem estilo e sem arquitetura (projeto que a sincronia criará na Fase 2)', () => {
    const missao = mapearMissao({ ...LINHA, estilo_arquitetural: null, arquitetura: null });
    expect(missao.tipo === 'dev' && [missao.estilo, missao.arquitetura]).toEqual([null, null]);
  });

  it('ignora vínculos sem stack legível', () => {
    const missao = mapearMissao({ ...LINHA, projeto_stacks: [{ stacks: null }, { stacks: { nome: 'Go' } }] });
    expect(missao.stacks).toEqual(['Go']);
  });

  it('aceita a stack embutida como lista (formato alternativo do PostgREST)', () => {
    const missao = mapearMissao({ ...LINHA, projeto_stacks: [{ stacks: [{ nome: 'Go' }] }] });
    expect(missao.stacks).toEqual(['Go']);
  });

  it.each([
    [{ tipo: 'vendas' }, 'Tipo de projeto desconhecido'],
    [{ fase: 'arquivado' }, 'Fase de projeto desconhecida'],
    [{ prioridade: 'urgente' }, 'Prioridade desconhecida'],
    [{ estilo_arquitetural: 'monolitico' }, 'Estilo arquitetural desconhecido'],
  ])('recusa valor desconhecido vindo do banco (%o)', (extra, mensagem) => {
    expect(() => mapearMissao({ ...LINHA, ...extra })).toThrow(mensagem);
  });

  it('põe as tags em ordem alfabética e os links na ordem da tela', () => {
    const missao = mapearMissao({
      ...LINHA_CONTEUDO,
      projeto_tags: [{ tags: { nome: 'Vídeo' } }, { tags: [{ nome: 'IA' }] }, { tags: null }],
      projeto_links: [
        { url: 'https://exemplo.com/2', titulo: null, ordem: 1 },
        { url: 'https://exemplo.com/1', titulo: 'Primeiro', ordem: 0 },
      ],
    });
    expect(missao.tags).toEqual(['IA', 'Vídeo']);
    expect(missao.links).toEqual([
      { url: 'https://exemplo.com/1', titulo: 'Primeiro' },
      { url: 'https://exemplo.com/2', titulo: null },
    ]);
  });
});

describe('salvarMissao', () => {
  const DADOS: DadosMissao = {
    tipo: 'dev',
    nome: 'Gestor',
    descricao: 'Ideias',
    arquitetura: 'Monolito',
    estilo: 'monolito',
    capacidades: ['ci_cd'],
    fase: 'desenho',
    prioridade: 'alta',
    prazo: '2026-12-31',
    clienteId: '00000000-0000-4000-8000-0000000000c1',
    stacks: ['Next.js'],
    tags: ['IA'],
    links: [{ url: 'https://exemplo.com/', titulo: null }],
  };

  /** Só o `rpc` importa aqui: o resto do cliente não é usado pela função. */
  function clienteFalso(resposta: { data: unknown; error: { code: string } | null }) {
    const rpc = vi.fn().mockResolvedValue(resposta);
    return { cliente: { rpc } as unknown as Parameters<typeof salvarMissao>[0], rpc };
  }

  it('cria pela salvar_missao_v5 com fase, gestão e cliente, sem XP', async () => {
    const { cliente, rpc } = clienteFalso({ data: 'id-novo', error: null });
    await expect(salvarMissao(cliente, null, DADOS)).resolves.toEqual({ ok: true, id: 'id-novo' });
    expect(rpc).toHaveBeenCalledWith('salvar_missao_v5', {
      p_id: null,
      p_tipo: 'dev',
      p_nome: 'Gestor',
      p_descricao: 'Ideias',
      p_arquitetura: 'Monolito',
      p_estilo: 'monolito',
      p_capacidades: ['ci_cd'],
      p_fase: 'desenho',
      p_prioridade: 'alta',
      p_prazo: '2026-12-31',
      p_cliente_id: DADOS.clienteId,
      p_stacks: ['Next.js'],
      p_tags: ['IA'],
      p_links: [{ url: 'https://exemplo.com/', titulo: null }],
    });
  });

  it('grava um tipo sem parte técnica com os campos técnicos nulos e, na edição, sem fase', async () => {
    const { cliente, rpc } = clienteFalso({ data: 'id', error: null });
    const servico: DadosMissao = {
      tipo: 'servico',
      nome: 'Site da Loja',
      descricao: 'Ideias',
      fase: null,
      prioridade: 'media',
      prazo: null,
      clienteId: null,
      stacks: [],
      tags: [],
      links: [],
    };
    await salvarMissao(cliente, 'id', servico);
    expect(rpc).toHaveBeenCalledWith(
      'salvar_missao_v5',
      expect.objectContaining({
        p_id: 'id',
        p_tipo: 'servico',
        p_arquitetura: null,
        p_estilo: null,
        p_capacidades: null,
        p_fase: null,
        p_cliente_id: null,
      }),
    );
  });

  it('devolve o código do erro do banco para a tela traduzir', async () => {
    const { cliente } = clienteFalso({ data: null, error: { code: '23505' } });
    await expect(salvarMissao(cliente, 'id', DADOS)).resolves.toEqual({ ok: false, codigo: '23505' });
  });
});

type Resposta = { data: unknown; error: { code: string } | null };

/**
 * Cliente falso para `mudarColuna`: a 1ª resposta é a do `update ... neq ...
 * select`, a 2ª a da leitura de existência (`select ... maybeSingle`).
 */
function clienteDeMudanca(gravacao: Resposta, leitura: Resposta = { data: null, error: null }) {
  const update = vi.fn();
  const neq = vi.fn();
  const cadeiaGravacao = {
    eq: () => ({ neq: (...args: unknown[]) => (neq(...args), { select: () => Promise.resolve(gravacao) }) }),
  };
  const cadeiaLeitura = { eq: () => ({ maybeSingle: () => Promise.resolve(leitura) }) };
  const from = vi.fn(() => ({
    update: (...args: unknown[]) => (update(...args), cadeiaGravacao),
    select: () => cadeiaLeitura,
  }));
  return { cliente: { from } as unknown as Parameters<typeof mudarColuna>[0], from, update, neq };
}

describe('mudarColuna', () => {
  it('grava só quando o valor é diferente e diz "movida"', async () => {
    const { cliente, from, update, neq } = clienteDeMudanca({ data: [{ id: 'p1' }], error: null });
    await expect(mudarFaseDaMissao(cliente, 'p1', 'pronto')).resolves.toBe('movida');
    expect(from).toHaveBeenCalledWith('projetos');
    expect(update).toHaveBeenCalledWith({ fase: 'pronto' });
    expect(neq).toHaveBeenCalledWith('fase', 'pronto');
  });

  it('repetir o valor atual não grava e diz "sem_mudanca" (idempotente)', async () => {
    const { cliente } = clienteDeMudanca({ data: [], error: null }, { data: { id: 'p1' }, error: null });
    await expect(mudarFaseDaMissao(cliente, 'p1', 'pronto')).resolves.toBe('sem_mudanca');
  });

  it('item que não existe (ou é de outro usuário) diz "inexistente"', async () => {
    const { cliente } = clienteDeMudanca({ data: [], error: null }, { data: null, error: null });
    await expect(fixarEmHoje(cliente, 'atualizacoes', 't1', true)).resolves.toBe('inexistente');
  });

  it('o limite de fixados (GF001) chega como ErroDeMissao com o código', async () => {
    const { cliente, from, update } = clienteDeMudanca({ data: null, error: { code: 'GF001' } });
    await expect(fixarEmHoje(cliente, 'atualizacoes', 't1', true)).rejects.toMatchObject({
      name: 'ErroDeMissao',
      operacao: 'fixar_em_hoje',
      codigo: 'GF001',
    });
    expect(from).toHaveBeenCalledWith('atualizacoes');
    expect(update).toHaveBeenCalledWith({ fixado_hoje: true });
  });

  it('falha na leitura de existência também vira ErroDeMissao', async () => {
    const { cliente } = clienteDeMudanca({ data: [], error: null }, { data: null, error: { code: '08006' } });
    await expect(mudarFaseDaMissao(cliente, 'p1', 'ideia')).rejects.toMatchObject({ codigo: '08006' });
  });
});
