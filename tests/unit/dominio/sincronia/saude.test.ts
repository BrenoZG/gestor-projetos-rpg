import { describe, expect, it } from 'vitest';

import { avaliarSincronia, descreverDecorrido } from '@/dominio/sincronia/saude';

const AGORA = new Date('2026-12-04T15:00:00Z');
const HORA = 3_600_000;

function horasAtras(horas: number): string {
  return new Date(AGORA.getTime() - horas * HORA).toISOString();
}

describe('avaliarSincronia (RF-38)', () => {
  it('sem nenhum envio, diz que nunca sincronizou', () => {
    expect(avaliarSincronia(null, AGORA)).toEqual({ tipo: 'nunca' });
  });

  it('23 h depois ainda está em dia', () => {
    expect(avaliarSincronia(horasAtras(23), AGORA)).toEqual({ tipo: 'em-dia', decorrido: 'há 23 h' });
  });

  it('exatamente 24 h ainda está em dia; o aviso é para mais de 24 h', () => {
    expect(avaliarSincronia(horasAtras(24), AGORA).tipo).toBe('em-dia');
  });

  it('25 h depois está atrasada', () => {
    expect(avaliarSincronia(horasAtras(25), AGORA)).toEqual({ tipo: 'atrasada', decorrido: 'há 1 dia' });
  });
});

describe('descreverDecorrido', () => {
  it.each([
    [0, 'agora'],
    [-5_000, 'agora'],
    [59_000, 'agora'],
    [12 * 60_000, 'há 12 min'],
    [3 * HORA, 'há 3 h'],
    [48 * HORA, 'há 2 dias'],
  ])('%i ms → %s', (ms, texto) => {
    expect(descreverDecorrido(ms)).toBe(texto);
  });
});
