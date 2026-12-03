import { describe, expect, it } from 'vitest';

import { ehDestinoAtual } from '@/dominio/acesso/navegacao';

const HOJE = { href: '/', prefixos: [] };
const PROJETOS = { href: '/projetos', prefixos: ['/missoes'] };
const MAIS = { href: '/configuracoes', prefixos: ['/tags'] };

describe('ehDestinoAtual', () => {
  it('a raiz só é atual nela mesma (senão marcaria todas as telas)', () => {
    expect(ehDestinoAtual('/', HOJE)).toBe(true);
    expect(ehDestinoAtual('/projetos', HOJE)).toBe(false);
  });

  it.each(['/projetos', '/missoes/abc', '/missoes/abc/editar', '/missoes/nova'])(
    '%s pertence a Projetos',
    (caminho) => {
      expect(ehDestinoAtual(caminho, PROJETOS)).toBe(true);
    },
  );

  it('não confunde prefixo de texto com pasta (/projetos-antigos não é /projetos)', () => {
    expect(ehDestinoAtual('/projetos-antigos', PROJETOS)).toBe(false);
    expect(ehDestinoAtual('/missoesx', PROJETOS)).toBe(false);
  });

  it('Tags aparece dentro de "Mais" no celular', () => {
    expect(ehDestinoAtual('/tags', MAIS)).toBe(true);
    expect(ehDestinoAtual('/configuracoes', MAIS)).toBe(true);
  });
});
