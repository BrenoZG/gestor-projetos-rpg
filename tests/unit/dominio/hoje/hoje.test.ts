import { describe, expect, it } from 'vitest';

import { dataEmSaoPaulo, montarHoje, somarDias, ultimaMudanca, type ItemDeHoje } from '@/dominio/hoje/hoje';

/** 01/12/2026 às 10h em São Paulo (13h UTC). */
const AGORA = new Date('2026-12-01T13:00:00Z');

function item(campos: Partial<ItemDeHoje> & Pick<ItemDeHoje, 'id'>): ItemDeHoje {
  return {
    tipo: 'tarefa',
    titulo: `Item ${campos.id}`,
    projetoId: 'p1',
    projetoNome: 'Projeto',
    prioridade: 'media',
    prazo: null,
    fixado: false,
    concluido: false,
    fase: null,
    atualizadoEm: '2026-11-30T12:00:00Z',
    ...campos,
  };
}

describe('dataEmSaoPaulo', () => {
  it('usa o dia de São Paulo, não o de UTC', () => {
    expect(dataEmSaoPaulo(new Date('2026-12-02T02:00:00Z'))).toBe('2026-12-01');
  });
});

describe('somarDias', () => {
  it('atravessa a virada do mês', () => {
    expect(somarDias('2026-11-29', 3)).toBe('2026-12-02');
  });
});

describe('ultimaMudanca', () => {
  const EDICAO = '2026-11-10T12:00:00+00:00';

  it('fica com a edição no painel quando o projeto não tem Mapa', () => {
    expect(ultimaMudanca(EDICAO, undefined, AGORA)).toBe('2026-11-10T12:00:00.000Z');
  });

  it('usa o fim do dia do Mapa, no fuso de São Paulo, quando ele é mais novo', () => {
    expect(ultimaMudanca(EDICAO, '2026-11-29', AGORA)).toBe('2026-11-30T02:59:59.999Z');
  });

  it('com o Mapa de hoje, a mudança é agora, nunca no futuro', () => {
    expect(ultimaMudanca(EDICAO, '2026-12-01', AGORA)).toBe(AGORA.toISOString());
  });

  it('ignora um Mapa mais velho que a edição', () => {
    expect(ultimaMudanca(EDICAO, '2026-11-01', AGORA)).toBe('2026-11-10T12:00:00.000Z');
  });

  it('ignora um Mapa com data no futuro', () => {
    expect(ultimaMudanca(EDICAO, '2026-12-02', AGORA)).toBe('2026-11-10T12:00:00.000Z');
  });
});

describe('montarHoje', () => {
  it('separa fixados, atrasados e vencendo em até 3 dias (inclusive)', () => {
    const hoje = montarHoje(
      [
        item({ id: 'f', fixado: true, prazo: '2026-11-20' }),
        item({ id: 'a', prazo: '2026-11-30' }),
        item({ id: 'v0', prazo: '2026-12-01' }),
        item({ id: 'v3', prazo: '2026-12-04' }),
        item({ id: 'fora', prazo: '2026-12-05' }),
      ],
      AGORA,
    );
    expect(hoje.fixados.map(({ id }) => id)).toEqual(['f']);
    expect(hoje.atrasados.map(({ id }) => id)).toEqual(['a']);
    expect(hoje.vencendo.map(({ id }) => id)).toEqual(['v0', 'v3']);
  });

  it('ignora itens concluídos em todas as listas', () => {
    const hoje = montarHoje([item({ id: 'c', concluido: true, fixado: true, prazo: '2026-11-01' })], AGORA);
    expect(hoje.fixados).toEqual([]);
    expect(hoje.atrasados).toEqual([]);
  });

  it('ordena os fixados por prioridade e depois pelo prazo, sem prazo por último', () => {
    const hoje = montarHoje(
      [
        item({ id: 'baixa', fixado: true, prioridade: 'baixa', prazo: '2026-12-01' }),
        item({ id: 'alta-sem', fixado: true, prioridade: 'alta' }),
        item({ id: 'alta-cedo', fixado: true, prioridade: 'alta', prazo: '2026-12-02' }),
      ],
      AGORA,
    );
    expect(hoje.fixados.map(({ id }) => id)).toEqual(['alta-cedo', 'alta-sem', 'baixa']);
  });

  it('lista como parado o projeto em Desenho ou Desenvolvimento sem edição há 14 dias ou mais', () => {
    const hoje = montarHoje(
      [
        item({
          id: 'parado',
          tipo: 'projeto',
          fase: 'desenvolvimento',
          atualizadoEm: '2026-11-17T13:00:00Z',
        }),
        item({ id: 'recente', tipo: 'projeto', fase: 'desenho', atualizadoEm: '2026-11-17T13:00:01Z' }),
        item({ id: 'pausado', tipo: 'projeto', fase: 'pausado', atualizadoEm: '2026-01-01T00:00:00Z' }),
        item({ id: 'tarefa', atualizadoEm: '2026-01-01T00:00:00Z' }),
      ],
      AGORA,
    );
    expect(hoje.parados.map(({ id }) => id)).toEqual(['parado']);
  });
});
