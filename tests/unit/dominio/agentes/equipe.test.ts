import { describe, expect, it } from 'vitest';

import { CATALOGO_DE_AGENTES, montarEquipe, type AgenteSincronizado } from '@/dominio/agentes/equipe';

const sincronizado = (nome: string, extra: Partial<AgenteSincronizado> = {}): AgenteSincronizado => ({
  nome,
  descricao: `Descrição de ${nome}`,
  modelo: 'sonnet',
  esforco: 'low',
  sincronizadoEm: '2026-12-28T12:00:00Z',
  ...extra,
});

const PRONTOS = [
  'verificador',
  'sentinela-seguranca',
  'explorador-de-contexto',
  'revisor-de-especificacao',
  'revisor-de-video',
];

describe('montarEquipe (RF-41)', () => {
  it('sem sincronia, mostra os 5 agentes prontos e, por último, o que está em estudo', () => {
    const equipe = montarEquipe([]);
    expect(equipe.map((m) => m.nome)).toEqual([...PRONTOS, 'hacker-etico']);
    expect(equipe.map((m) => m.situacao)).toEqual([...PRONTOS.map(() => 'pronto'), 'em-estudo']);
    expect(equipe.every((m) => m.sincronia === null)).toBe(true);
  });

  it('junta modelo e esforço do PC ao agente do catálogo, sem trocar o texto dele', () => {
    const verificador = montarEquipe([sincronizado('verificador')]).find((m) => m.nome === 'verificador');
    expect(verificador).toMatchObject({
      titulo: 'Verificador',
      filhote: 'verificador',
      sincronia: { modelo: 'sonnet', esforco: 'low' },
    });
    expect(verificador?.oQueFaz).not.toContain('Descrição de');
  });

  it('agente sem desenho entra com o filhote neutro, antes dos em estudo', () => {
    const equipe = montarEquipe([sincronizado('zelador'), sincronizado('arquivista', { descricao: '' })]);
    expect(equipe.map((m) => m.nome)).toEqual([...PRONTOS, 'arquivista', 'zelador', 'hacker-etico']);
    expect(equipe.find((m) => m.nome === 'zelador')).toMatchObject({
      titulo: 'zelador',
      filhote: 'neutro',
      objetivo: null,
      oQueFaz: 'Descrição de zelador',
      situacao: 'pronto',
    });
    expect(equipe.find((m) => m.nome === 'arquivista')?.oQueFaz).toBe('Sem descrição.');
  });

  it('agente em estudo vira pronto quando o PC passa a enviá-lo', () => {
    const hacker = montarEquipe([sincronizado('hacker-etico')]).find((m) => m.nome === 'hacker-etico');
    expect(hacker?.situacao).toBe('pronto');
    // Quem diz que está em estudo é a etiqueta: o texto continua valendo depois.
    expect(hacker?.oQueFaz).not.toMatch(/não existe|em estudo/i);
  });

  it('nenhum agente se repete', () => {
    const nomes = montarEquipe(CATALOGO_DE_AGENTES.map((a) => sincronizado(a.nome))).map((m) => m.nome);
    expect(new Set(nomes).size).toBe(nomes.length);
  });
});
