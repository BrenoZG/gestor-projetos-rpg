import { describe, expect, it } from 'vitest';

import { ehDataDeCalendario } from '@/acoes/campos-de-gestao';

describe('ehDataDeCalendario', () => {
  it.each(['2026-12-31', '2028-02-29', '2000-01-01', '2100-12-31'])('aceita %s', (data) => {
    expect(ehDataDeCalendario(data)).toBe(true);
  });

  it.each([
    ['2026-02-29', 'dia que não existe (ano não bissexto)'],
    ['2026-04-31', 'dia 31 em mês de 30'],
    ['2026-13-01', 'mês 13 (antes lançava RangeError)'],
    ['2026-00-10', 'mês zero'],
    ['2026-01-32', 'dia 32'],
    ['1999-12-31', 'antes de 2000'],
    ['2101-01-01', 'depois de 2100'],
    ['31/12/2026', 'formato brasileiro'],
    ['2026-1-5', 'sem zeros'],
    ['', 'vazio'],
  ])('recusa %s (%s)', (data) => {
    expect(ehDataDeCalendario(data)).toBe(false);
  });
});
