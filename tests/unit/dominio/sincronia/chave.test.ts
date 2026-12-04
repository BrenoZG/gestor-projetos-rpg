import { createHash } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { gerarChaveSincronia, hashDaChave } from '@/dominio/sincronia/chave';
import { FORMATO_CHAVE } from '@/dominio/sincronia/lote';

describe('gerarChaveSincronia (RF-35)', () => {
  it('gera uma chave no formato aceito pela rota e pelo banco', () => {
    expect(gerarChaveSincronia().chave).toMatch(FORMATO_CHAVE);
  });

  it('devolve o SHA-256 hexadecimal da própria chave, igual ao que o banco calcula', () => {
    const { chave, hash } = gerarChaveSincronia();
    expect(hash).toBe(createHash('sha256').update(chave).digest('hex'));
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
  });

  it('nunca repete a chave', () => {
    const chaves = new Set(Array.from({ length: 50 }, () => gerarChaveSincronia().chave));
    expect(chaves.size).toBe(50);
  });
});

describe('hashDaChave', () => {
  it('é determinístico', () => {
    expect(hashDaChave('pts_x')).toBe(hashDaChave('pts_x'));
  });
});
