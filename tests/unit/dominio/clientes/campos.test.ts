import { describe, expect, it } from 'vitest';

import { mascararContato } from '@/dominio/clientes/campos';

describe('mascararContato', () => {
  it('mostra só a primeira letra e o domínio do e-mail', () => {
    expect(mascararContato('ana.souza@exemplo.com')).toBe('a***@exemplo.com');
  });

  it('mostra só os 4 últimos dígitos do telefone', () => {
    expect(mascararContato('(11) 91234-5678')).toBe('•••• 5678');
  });

  it('esconde inteiro o contato curto demais para mascarar', () => {
    expect(mascararContato('123')).toBe('••••');
  });

  it('devolve null quando não há contato', () => {
    expect(mascararContato(null)).toBeNull();
  });
});
