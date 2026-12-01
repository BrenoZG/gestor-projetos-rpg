import { describe, expect, it } from 'vitest';

import {
  CAPACIDADES,
  ESTILOS_ARQUITETURAIS,
  FASES_PROJETO,
  LIMITES_MISSAO,
  PRIORIDADES,
  ROTULOS_FASE,
  ROTULOS_PRIORIDADE,
  ROTULOS_CAPACIDADE,
  ROTULOS_ESTILO,
  ROTULOS_STATUS,
  ROTULOS_TIPO,
  STATUS_MISSAO,
  TIPOS_PROJETO,
  ehCapacidade,
  ehEstiloArquitetural,
  ehFaseProjeto,
  ehPrioridade,
  ehStatusMissao,
  ehTipoProjeto,
} from '@/dominio/missoes/campos';

describe('LIMITES_MISSAO', () => {
  it('segue a seção 3 de requisitos.md', () => {
    expect(LIMITES_MISSAO).toEqual({
      nome: { minimo: 3, maximo: 80 },
      descricao: { minimo: 1, maximo: 2000 },
      arquitetura: { minimo: 1, maximo: 20000 },
      stacks: { minimo: 1, maximo: 20 },
      nomeStack: { minimo: 1, maximo: 40 },
      ferramentas: { minimo: 0, maximo: 20 },
      tags: { minimo: 0, maximo: 10 },
      nomeTag: { minimo: 1, maximo: 30 },
      links: { minimo: 0, maximo: 20 },
      url: { maximo: 2000 },
      tituloLink: { maximo: 80 },
    });
  });
});

describe('tipo do projeto (RN-15, D4)', () => {
  it('tem Software, Conteúdo, Serviço e Geral, nessa ordem', () => {
    expect(TIPOS_PROJETO).toEqual(['dev', 'conteudo', 'servico', 'geral']);
  });

  it('tem rótulo para cada tipo', () => {
    expect(ROTULOS_TIPO).toEqual({
      dev: 'Software',
      conteudo: 'Conteúdo',
      servico: 'Serviço para cliente',
      geral: 'Geral',
    });
  });

  it.each(['dev', 'conteudo', 'servico', 'geral'])('reconhece "%s"', (valor) => {
    expect(ehTipoProjeto(valor)).toBe(true);
  });

  it.each(['DEV', 'Geral', 'vendas', ''])('rejeita "%s"', (valor) => {
    expect(ehTipoProjeto(valor)).toBe(false);
  });
});

describe('status da Missão', () => {
  it('tem os três status, na ordem das colunas do Quadro', () => {
    expect(STATUS_MISSAO).toEqual(['backlog', 'desenvolvimento', 'concluido']);
  });

  it('tem rótulo para cada status', () => {
    expect(ROTULOS_STATUS).toEqual({
      backlog: 'Backlog',
      desenvolvimento: 'Desenvolvimento',
      concluido: 'Concluído',
    });
  });

  it.each(['backlog', 'desenvolvimento', 'concluido'])('reconhece "%s"', (valor) => {
    expect(ehStatusMissao(valor)).toBe(true);
  });

  it.each(['Backlog', 'concluído', '', 'arquivado'])('rejeita "%s"', (valor) => {
    expect(ehStatusMissao(valor)).toBe(false);
  });
});

describe('estilo arquitetural', () => {
  it('tem os 7 estilos da RN-14, do mais simples ao mais distribuído', () => {
    expect(ESTILOS_ARQUITETURAIS).toEqual([
      'script',
      'monolito',
      'monolito_modular',
      'hexagonal',
      'serverless',
      'eventos',
      'microsservicos',
    ]);
  });

  it('tem rótulo para cada estilo', () => {
    expect(ROTULOS_ESTILO).toEqual({
      script: 'Script ou automação',
      monolito: 'Monolito',
      monolito_modular: 'Monolito modular',
      hexagonal: 'Hexagonal / Clean',
      serverless: 'Serverless',
      eventos: 'Orientado a eventos',
      microsservicos: 'Microsserviços',
    });
  });

  it.each(['script', 'microsservicos'])('reconhece "%s"', (valor) => {
    expect(ehEstiloArquitetural(valor)).toBe(true);
  });

  it.each(['Monolito', 'monolitico', ''])('rejeita "%s"', (valor) => {
    expect(ehEstiloArquitetural(valor)).toBe(false);
  });
});

describe('capacidades', () => {
  it('tem as 8 capacidades da RN-14', () => {
    expect(CAPACIDADES).toEqual([
      'autenticacao',
      'banco_de_dados',
      'api_externa',
      'tempo_real',
      'filas',
      'ia',
      'ci_cd',
      'mobile',
    ]);
  });

  it('tem rótulo para cada capacidade', () => {
    expect(ROTULOS_CAPACIDADE).toEqual({
      autenticacao: 'Autenticação',
      banco_de_dados: 'Banco de dados',
      api_externa: 'Integração com API externa',
      tempo_real: 'Tempo real',
      filas: 'Filas e processamento assíncrono',
      ia: 'IA ou machine learning',
      ci_cd: 'CI/CD e deploy',
      mobile: 'App mobile',
    });
  });

  it.each(['autenticacao', 'mobile'])('reconhece "%s"', (valor) => {
    expect(ehCapacidade(valor)).toBe(true);
  });

  it.each(['Autenticação', 'blockchain', ''])('rejeita "%s"', (valor) => {
    expect(ehCapacidade(valor)).toBe(false);
  });
});

describe('fase do projeto (D3)', () => {
  it('tem as sete fases, na ordem das colunas do Quadro', () => {
    expect(FASES_PROJETO).toEqual([
      'ideia',
      'desenho',
      'desenvolvimento',
      'pronto',
      'em_producao',
      'pausado',
      'encerrado',
    ]);
  });

  it('tem rótulo para cada fase', () => {
    expect(Object.keys(ROTULOS_FASE)).toEqual([...FASES_PROJETO]);
    expect(ROTULOS_FASE.em_producao).toBe('Em produção');
  });

  it.each(['ideia', 'em_producao'])('reconhece "%s"', (valor) => {
    expect(ehFaseProjeto(valor)).toBe(true);
  });

  it.each(['backlog', 'Ideia', ''])('rejeita "%s"', (valor) => {
    expect(ehFaseProjeto(valor)).toBe(false);
  });
});

describe('prioridade (D5)', () => {
  it('vai da mais alta para a mais baixa, com rótulos', () => {
    expect(PRIORIDADES).toEqual(['alta', 'media', 'baixa']);
    expect(ROTULOS_PRIORIDADE).toEqual({ alta: 'Alta', media: 'Média', baixa: 'Baixa' });
  });

  it.each([
    ['alta', true],
    ['urgente', false],
  ])('ehPrioridade("%s") é %s', (valor, esperado) => {
    expect(ehPrioridade(valor)).toBe(esperado);
  });
});
