/**
 * Campos da Missão (requisitos.md §3). Os mesmos limites estão nos `CHECK`s
 * das migrations `criar_missoes` e `rank_por_arquitetura`; os testes de banco
 * cobrem a fronteira.
 */

export const LIMITES_MISSAO = {
  nome: { minimo: 3, maximo: 80 },
  descricao: { minimo: 1, maximo: 2000 },
  arquitetura: { minimo: 1, maximo: 20000 },
  stacks: { minimo: 1, maximo: 20 },
  /** O requisito limita só a quantidade; 40 evita "tags-parágrafo" (decisão do M1b). */
  nomeStack: { minimo: 1, maximo: 40 },
  /** Ferramentas das Missões Gerais: as mesmas tabelas das stacks, mas opcionais (RN-15). */
  ferramentas: { minimo: 0, maximo: 20 },
  tags: { minimo: 0, maximo: 10 },
  nomeTag: { minimo: 1, maximo: 30 },
  links: { minimo: 0, maximo: 20 },
  url: { maximo: 2000 },
  tituloLink: { maximo: 80 },
} as const;

/**
 * Tipos de trabalho (RN-15, D4). Só Software (`dev`, nome antigo no banco) tem
 * a parte técnica; os outros não têm nenhuma.
 */
export const TIPOS_PROJETO = ['dev', 'conteudo', 'servico', 'geral'] as const;

export type TipoProjeto = (typeof TIPOS_PROJETO)[number];

export const ROTULOS_TIPO: Readonly<Record<TipoProjeto, string>> = {
  dev: 'Software',
  conteudo: 'Conteúdo',
  servico: 'Serviço para cliente',
  geral: 'Geral',
};

/**
 * Fases de vida do projeto (D3), na ordem das colunas do Quadro. O `status`
 * antigo é derivado delas no banco (trigger `projetos_a_fase_e_status`).
 */
export const FASES_PROJETO = [
  'ideia',
  'desenho',
  'desenvolvimento',
  'pronto',
  'em_producao',
  'pausado',
  'encerrado',
] as const;

export type FaseProjeto = (typeof FASES_PROJETO)[number];

export const ROTULOS_FASE: Readonly<Record<FaseProjeto, string>> = {
  ideia: 'Ideia',
  desenho: 'Desenho',
  desenvolvimento: 'Desenvolvimento',
  pronto: 'Pronto',
  em_producao: 'Em produção',
  pausado: 'Pausado',
  encerrado: 'Encerrado',
};

/** Fases em que o trabalho terminou: o item sai de Hoje e não conta como atrasado. */
export const FASES_TERMINADAS: ReadonlySet<FaseProjeto> = new Set(['pronto', 'em_producao', 'encerrado']);

/** Prioridade (D5), da mais alta para a mais baixa. */
export const PRIORIDADES = ['alta', 'media', 'baixa'] as const;

export type Prioridade = (typeof PRIORIDADES)[number];

export const ROTULOS_PRIORIDADE: Readonly<Record<Prioridade, string>> = {
  alta: 'Alta',
  media: 'Média',
  baixa: 'Baixa',
};

/** Na ordem das colunas do Quadro. */
export const STATUS_MISSAO = ['backlog', 'desenvolvimento', 'concluido'] as const;

export type StatusMissao = (typeof STATUS_MISSAO)[number];

export const ROTULOS_STATUS: Readonly<Record<StatusMissao, string>> = {
  backlog: 'Backlog',
  desenvolvimento: 'Desenvolvimento',
  concluido: 'Concluído',
};

/** Estilos da RN-14, do mais simples ao mais distribuído (a ordem da tela). */
export const ESTILOS_ARQUITETURAIS = [
  'script',
  'monolito',
  'monolito_modular',
  'hexagonal',
  'serverless',
  'eventos',
  'microsservicos',
] as const;

export type EstiloArquitetural = (typeof ESTILOS_ARQUITETURAIS)[number];

export const ROTULOS_ESTILO: Readonly<Record<EstiloArquitetural, string>> = {
  script: 'Script ou automação',
  monolito: 'Monolito',
  monolito_modular: 'Monolito modular',
  hexagonal: 'Hexagonal / Clean',
  serverless: 'Serverless',
  eventos: 'Orientado a eventos',
  microsservicos: 'Microsserviços',
};

/** Capacidades da RN-14: o que a Missão precisa entregar além do código de negócio. */
export const CAPACIDADES = [
  'autenticacao',
  'banco_de_dados',
  'api_externa',
  'tempo_real',
  'filas',
  'ia',
  'ci_cd',
  'mobile',
] as const;

export type Capacidade = (typeof CAPACIDADES)[number];

export const ROTULOS_CAPACIDADE: Readonly<Record<Capacidade, string>> = {
  autenticacao: 'Autenticação',
  banco_de_dados: 'Banco de dados',
  api_externa: 'Integração com API externa',
  tempo_real: 'Tempo real',
  filas: 'Filas e processamento assíncrono',
  ia: 'IA ou machine learning',
  ci_cd: 'CI/CD e deploy',
  mobile: 'App mobile',
};

/** Link de referência de uma Missão (RF-26); o endereço já passou por `validarUrlDeLink`. */
export type LinkReferencia = { url: string; titulo: string | null };

/** Campos de uma Missão já validados e limpos, prontos para gravar. */
export type DadosMissao = {
  nome: string;
  descricao: string;
  /** Fase inicial no cadastro; `null` na edição, que não muda a fase (Quadro e detalhe mudam). */
  fase: FaseProjeto | null;
  prioridade: Prioridade;
  /** Data `AAAA-MM-DD`, ou `null` sem prazo. */
  prazo: string | null;
  clienteId: string | null;
  /** Stacks (Software) ou ferramentas (outros tipos). */
  stacks: string[];
  tags: string[];
  links: LinkReferencia[];
} & (
  | { tipo: 'dev'; arquitetura: string; estilo: EstiloArquitetural; capacidades: Capacidade[] }
  | { tipo: TipoSemTecnica }
);

/** Tipos sem a parte técnica (RN-15, D4). */
export type TipoSemTecnica = Exclude<TipoProjeto, 'dev'>;

/**
 * Confere se um texto é um dos tipos de projeto (valor vindo de formulário ou do banco).
 *
 * @param valor - Texto a conferir.
 * @returns `true` se estiver em {@link TIPOS_PROJETO}.
 */
export function ehTipoProjeto(valor: string): valor is TipoProjeto {
  return (TIPOS_PROJETO as readonly string[]).includes(valor);
}

/**
 * Confere se um texto é uma das fases do projeto (valor vindo de formulário ou do banco).
 *
 * @param valor - Texto a conferir.
 * @returns `true` se estiver em {@link FASES_PROJETO}.
 */
export function ehFaseProjeto(valor: string): valor is FaseProjeto {
  return (FASES_PROJETO as readonly string[]).includes(valor);
}

/**
 * Confere se um texto é uma das prioridades (valor vindo de formulário ou do banco).
 *
 * @param valor - Texto a conferir.
 * @returns `true` se for `alta`, `media` ou `baixa`.
 */
export function ehPrioridade(valor: string): valor is Prioridade {
  return (PRIORIDADES as readonly string[]).includes(valor);
}

/**
 * Confere se um texto é um dos status da Missão (valor vindo de formulário ou do banco).
 *
 * @param valor - Texto a conferir.
 * @returns `true` se for `backlog`, `desenvolvimento` ou `concluido`.
 */
export function ehStatusMissao(valor: string): valor is StatusMissao {
  return (STATUS_MISSAO as readonly string[]).includes(valor);
}

/**
 * Confere se um texto é um dos estilos arquiteturais da RN-14.
 *
 * @param valor - Texto a conferir (formulário ou banco).
 * @returns `true` se estiver em {@link ESTILOS_ARQUITETURAIS}.
 */
export function ehEstiloArquitetural(valor: string): valor is EstiloArquitetural {
  return (ESTILOS_ARQUITETURAIS as readonly string[]).includes(valor);
}

/**
 * Confere se um texto é uma das capacidades da RN-14.
 *
 * @param valor - Texto a conferir (formulário ou banco).
 * @returns `true` se estiver em {@link CAPACIDADES}.
 */
export function ehCapacidade(valor: string): valor is Capacidade {
  return (CAPACIDADES as readonly string[]).includes(valor);
}
