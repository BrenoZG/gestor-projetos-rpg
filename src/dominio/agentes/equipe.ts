/**
 * A equipe de agentes da tela Agentes (RF-41): o catálogo escrito à mão, com o
 * texto curto e o boneco de cada um, junto do que o PC enviou na sincronia.
 */

/** Agente como o PC envia na sincronia (RF-36). */
export type AgenteSincronizado = {
  nome: string;
  descricao: string;
  modelo: string | null;
  esforco: string | null;
  sincronizadoEm: string;
};

type Situacao = 'pronto' | 'em-estudo';

/** Agentes com boneco próprio. `nome` é o nome técnico, igual ao que o PC envia. */
export const CATALOGO_DE_AGENTES = [
  {
    nome: 'verificador',
    titulo: 'Verificador',
    objetivo: 'Provar que o “pronto” está pronto.',
    oQueFaz: 'Roda testes e checagens, lê a mudança e responde aprovado, reprovado ou não verificado.',
    situacao: 'pronto',
  },
  {
    nome: 'sentinela-seguranca',
    titulo: 'Sentinela de segurança',
    objetivo: 'Achar a brecha antes de publicar.',
    oQueFaz:
      'Procura senhas expostas, dependências com falha e páginas privadas abertas, em um site rodando no PC.',
    situacao: 'pronto',
  },
  {
    nome: 'explorador-de-contexto',
    titulo: 'Explorador de contexto',
    objetivo: 'Conhecer o terreno antes de construir.',
    oQueFaz: 'Lê o projeto e entrega um dossiê em que cada afirmação aponta o arquivo e a linha.',
    situacao: 'pronto',
  },
  {
    nome: 'revisor-de-especificacao',
    titulo: 'Revisor de especificação',
    objetivo: 'Pegar o plano furado antes do código.',
    oQueFaz: 'Dá nota ao desenho em cinco critérios e aponta o que está vago ou falta decidir.',
    situacao: 'pronto',
  },
  {
    nome: 'revisor-de-video',
    titulo: 'Revisor de vídeo',
    objetivo: 'Não deixar defeito ir ao ar.',
    oQueFaz: 'Mede duração, volume e fala contra o roteiro e examina os quadros do episódio.',
    situacao: 'pronto',
  },
  {
    nome: 'hacker-etico',
    titulo: 'Hacker ético',
    objetivo: 'Atacar o que é nosso antes que outro ataque.',
    oQueFaz: 'Vai testar os projetos como um invasor faria. Ainda não existe: está em estudo.',
    situacao: 'em-estudo',
  },
] as const satisfies readonly {
  nome: string;
  titulo: string;
  objetivo: string;
  oQueFaz: string;
  situacao: Situacao;
}[];

/** Boneco de um agente: o do catálogo, ou o neutro para quem ainda não tem desenho. */
export type NomeFilhote = (typeof CATALOGO_DE_AGENTES)[number]['nome'] | 'neutro';

export type MembroDaEquipe = {
  nome: string;
  titulo: string;
  filhote: NomeFilhote;
  /** Nulo no agente fora do catálogo, que só tem a descrição enviada pelo PC. */
  objetivo: string | null;
  oQueFaz: string;
  situacao: Situacao;
  /** Nulo quando o agente não veio na última sincronia. */
  sincronia: AgenteSincronizado | null;
};

/**
 * Junta o catálogo ao que o PC enviou.
 *
 * Ordem: prontos do catálogo, agentes sem desenho (alfabética) e, no fim, os em
 * estudo. Um agente em estudo que o PC passa a enviar já existe: vira pronto.
 *
 * @param sincronizados - Agentes da última sincronia; vazio se ainda não houve.
 * @returns A equipe na ordem da tela.
 */
export function montarEquipe(sincronizados: readonly AgenteSincronizado[]): MembroDaEquipe[] {
  const porNome = new Map(sincronizados.map((agente) => [agente.nome, agente]));

  const doCatalogo = CATALOGO_DE_AGENTES.map((agente): MembroDaEquipe => {
    const sincronia = porNome.get(agente.nome) ?? null;
    porNome.delete(agente.nome);
    return { ...agente, filhote: agente.nome, situacao: sincronia ? 'pronto' : agente.situacao, sincronia };
  });

  const semDesenho = [...porNome.values()]
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
    .map((agente): MembroDaEquipe => ({
      nome: agente.nome,
      titulo: agente.nome,
      filhote: 'neutro',
      objetivo: null,
      oQueFaz: agente.descricao || 'Sem descrição.',
      situacao: 'pronto',
      sincronia: agente,
    }));

  return [
    ...doCatalogo.filter((membro) => membro.situacao === 'pronto'),
    ...semDesenho,
    ...doCatalogo.filter((membro) => membro.situacao === 'em-estudo'),
  ];
}
