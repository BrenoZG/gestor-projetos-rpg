import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Regressão: com `cacheComponents`, ler o Supabase antes de `connection()` faz
 * o Next interromper a pré-renderização (`Date.now()` no cliente de Auth), e a
 * seção registrava isso como `supabase_falhou` em toda visita a Configurações.
 */
const ordem: string[] = [];

vi.mock('next/server', () => ({
  connection: vi.fn(async () => {
    ordem.push('connection');
  }),
}));
vi.mock('@/lib/supabase/servidor', () => ({
  criarClienteServidor: vi.fn(async () => {
    ordem.push('cliente');
    return {};
  }),
}));
vi.mock('@/dados/sincronia', async (original) => ({
  ...(await original<typeof import('@/dados/sincronia')>()),
  lerEstadoDaChave: vi.fn(async () => ({ ativa: null, ultimaSincronia: null })),
}));

const { SecaoSincronia } = await import('@/componentes/configuracoes/secao-sincronia');

describe('SecaoSincronia', () => {
  beforeEach(() => {
    ordem.length = 0;
  });

  it('marca a renderização como da requisição antes de abrir o cliente do Supabase', async () => {
    await SecaoSincronia();
    expect(ordem).toEqual(['connection', 'cliente']);
  });
});
