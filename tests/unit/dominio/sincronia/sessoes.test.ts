import { describe, expect, it } from 'vitest';

import { formatarDuracao, mesEmSaoPaulo, somarSessoesPorMes } from '@/dominio/sincronia/sessoes';

describe('somarSessoesPorMes (RF-39)', () => {
  it('soma 3 sessões de novembro de um projeto: 60 min e US$ 6', () => {
    const meses = somarSessoesPorMes([
      { pasta: 'DevNine Agent', inicio: '2026-11-03T13:00:00Z', duracaoS: 600, custoUsd: 1 },
      { pasta: 'DevNine Agent', inicio: '2026-11-10T13:00:00Z', duracaoS: 1200, custoUsd: 2 },
      { pasta: 'DevNine Agent', inicio: '2026-11-20T13:00:00Z', duracaoS: 1800, custoUsd: 3 },
    ]);

    expect(meses).toEqual([
      {
        mes: '2026-11',
        linhas: [{ pasta: 'DevNine Agent', sessoes: 3, minutos: 60, custoUsd: 6, semPreco: 0 }],
        total: { sessoes: 3, minutos: 60, custoUsd: 6, semPreco: 0 },
      },
    ]);
  });

  it('separa os meses (mais recente primeiro) e as pastas (mais cara primeiro)', () => {
    const meses = somarSessoesPorMes([
      { pasta: 'A', inicio: '2026-11-03T13:00:00Z', duracaoS: 60, custoUsd: 1 },
      { pasta: 'B', inicio: '2026-12-01T13:00:00Z', duracaoS: 60, custoUsd: 1 },
      { pasta: 'C', inicio: '2026-12-02T13:00:00Z', duracaoS: 60, custoUsd: 5 },
    ]);

    expect(meses.map((mes) => mes.mes)).toEqual(['2026-12', '2026-11']);
    expect(meses[0]?.linhas.map((linha) => linha.pasta)).toEqual(['C', 'B']);
  });

  it('conta à parte a sessão sem preço, sem somar zero escondido', () => {
    const [mes] = somarSessoesPorMes([
      { pasta: 'A', inicio: '2026-11-03T13:00:00Z', duracaoS: 60, custoUsd: null },
      { pasta: 'A', inicio: '2026-11-04T13:00:00Z', duracaoS: 60, custoUsd: 2 },
    ]);

    expect(mes?.total).toEqual({ sessoes: 2, minutos: 2, custoUsd: 2, semPreco: 1 });
  });

  it('não devolve mês sem sessões', () => {
    expect(somarSessoesPorMes([])).toEqual([]);
  });
});

describe('mesEmSaoPaulo', () => {
  it('a 01h UTC do dia 1º ainda é o mês anterior em São Paulo', () => {
    expect(mesEmSaoPaulo('2026-12-01T01:00:00Z')).toBe('2026-11');
  });

  it('as 03h UTC do dia 1º já são o mês novo', () => {
    expect(mesEmSaoPaulo('2026-12-01T03:00:00Z')).toBe('2026-12');
  });
});

describe('formatarDuracao', () => {
  it.each([
    [0, '0 min'],
    [45, '45 min'],
    [60, '1 h 00 min'],
    [125.4, '2 h 05 min'],
  ])('%d min → %s', (minutos, texto) => {
    expect(formatarDuracao(minutos)).toBe(texto);
  });
});
