import { createElement } from 'react';
import { prerender } from 'react-dom/static';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ErroDeSincronia, type listarAgentes } from '@/dados/sincronia';

const listar = vi.fn<typeof listarAgentes>();

vi.mock('next/server', () => ({ connection: vi.fn(async () => undefined) }));
vi.mock('@/lib/supabase/servidor', () => ({ criarClienteServidor: vi.fn(async () => ({})) }));
vi.mock('@/lib/log', () => ({ registrarEvento: vi.fn() }));
vi.mock('@/dados/sincronia', async (original) => ({
  ...(await original<typeof import('@/dados/sincronia')>()),
  listarAgentes: (...args: Parameters<typeof listarAgentes>) => listar(...args),
}));

const { default: PaginaAgentes } = await import('@/app/(painel)/agentes/page');

const renderizar = async () => new Response((await prerender(createElement(PaginaAgentes))).prelude).text();

describe('página Agentes (RF-39, RF-41)', () => {
  // Com chaves: função devolvida pelo beforeEach roda como limpeza no fim do teste.
  beforeEach(() => {
    listar.mockReset();
  });

  it('se a sincronia falhar, avisa o erro e mantém a equipe na tela', async () => {
    listar.mockRejectedValue(new ErroDeSincronia('listar_agentes', '42501'));
    const html = await renderizar();
    expect(html).toContain('role="alert"');
    expect(html).toContain('Verificador');
    expect(html).toContain('Hacker ético');
    expect(html).not.toContain('42501');
  });

  it('mostra modelo e esforço do agente sincronizado, sem aviso', async () => {
    listar.mockResolvedValue([
      {
        nome: 'verificador',
        descricao: 'd',
        modelo: 'sonnet',
        esforco: 'low',
        sincronizadoEm: '2026-12-28T12:00:00Z',
      },
    ]);
    const html = await renderizar();
    expect(html).toMatch(/Modelo<\/dt><dd[^>]*>sonnet</);
    expect(html).toMatch(/Esforço<\/dt><dd[^>]*>low</);
    expect(html).not.toContain('role="alert"');
    expect(html).not.toContain('primeira sincronia');
  });
});
