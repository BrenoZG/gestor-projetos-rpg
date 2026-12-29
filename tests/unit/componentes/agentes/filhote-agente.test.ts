import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { FilhoteAgente } from '@/componentes/agentes/filhote-agente';
import { montarEquipe } from '@/dominio/agentes/equipe';

const desenhar = (filhote: Parameters<typeof FilhoteAgente>[0]['filhote']) =>
  renderToStaticMarkup(createElement(FilhoteAgente, { filhote }));

describe('FilhoteAgente (RF-41)', () => {
  const filhotes = [...montarEquipe([]).map((m) => m.filhote), 'neutro' as const];

  it('cada filhote tem um desenho próprio', () => {
    expect(new Set(filhotes.map(desenhar)).size).toBe(filhotes.length);
  });

  it('é decorativo e não usa estilo inline, que a CSP bloqueia', () => {
    for (const filhote of filhotes) {
      const html = desenhar(filhote);
      expect(html).toMatch(/^<div aria-hidden="true"/);
      expect(html).not.toMatch(/\sstyle=/);
    }
  });
});
