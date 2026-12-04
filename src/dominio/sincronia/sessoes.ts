/**
 * Sessões somadas por mês e por projeto (RF-39), no fuso de São Paulo
 * (RNF-05). Grão de entrada: 1 sessão; grão de saída: 1 linha por mês e pasta.
 */

const FORMATO_MES = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Sao_Paulo',
  year: 'numeric',
  month: '2-digit',
});

const SEGUNDOS_POR_MINUTO = 60;
const MINUTOS_POR_HORA = 60;

export type SessaoParaSomar = { pasta: string; inicio: string; duracaoS: number; custoUsd: number | null };

export type LinhaDoMes = {
  pasta: string;
  sessoes: number;
  minutos: number;
  custoUsd: number;
  /** Sessões sem preço conhecido: o custo do mês fica subestimado. */
  semPreco: number;
};

export type Mes = { mes: string; linhas: LinhaDoMes[]; total: Omit<LinhaDoMes, 'pasta'> };

/** Mês `AAAA-MM` da data, no fuso de São Paulo (a virada do mês é à meia-noite de lá). */
export function mesEmSaoPaulo(iso: string): string {
  return FORMATO_MES.format(new Date(iso)).slice(0, 7);
}

function vazia(pasta: string): LinhaDoMes {
  return { pasta, sessoes: 0, minutos: 0, custoUsd: 0, semPreco: 0 };
}

function somar(linha: LinhaDoMes, sessao: SessaoParaSomar): void {
  linha.sessoes += 1;
  linha.minutos += sessao.duracaoS / SEGUNDOS_POR_MINUTO;
  if (sessao.custoUsd === null) linha.semPreco += 1;
  else linha.custoUsd += sessao.custoUsd;
}

/**
 * Agrupa as sessões por mês (mais recente primeiro) e, dentro do mês, por
 * pasta (mais cara primeiro), com o total do mês.
 *
 * @param sessoes - Sessões do período.
 * @returns Um item por mês com sessões.
 */
export function somarSessoesPorMes(sessoes: readonly SessaoParaSomar[]): Mes[] {
  const porMes = new Map<string, Map<string, LinhaDoMes>>();
  for (const sessao of sessoes) {
    const mes = mesEmSaoPaulo(sessao.inicio);
    const pastas = porMes.get(mes) ?? new Map<string, LinhaDoMes>();
    porMes.set(mes, pastas);
    const linha = pastas.get(sessao.pasta) ?? vazia(sessao.pasta);
    pastas.set(sessao.pasta, linha);
    somar(linha, sessao);
  }

  return [...porMes.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([mes, pastas]) => {
      const linhas = [...pastas.values()].sort(
        (a, b) => b.custoUsd - a.custoUsd || a.pasta.localeCompare(b.pasta),
      );
      const total = linhas.reduce(
        (soma, linha) => ({
          sessoes: soma.sessoes + linha.sessoes,
          minutos: soma.minutos + linha.minutos,
          custoUsd: soma.custoUsd + linha.custoUsd,
          semPreco: soma.semPreco + linha.semPreco,
        }),
        { sessoes: 0, minutos: 0, custoUsd: 0, semPreco: 0 },
      );
      return { mes, linhas, total };
    });
}

/**
 * Duração para exibir.
 *
 * @param minutos - Minutos (podem ter fração).
 * @returns Ex.: "45 min", "2 h 05 min".
 */
export function formatarDuracao(minutos: number): string {
  const inteiros = Math.round(minutos);
  if (inteiros < MINUTOS_POR_HORA) return `${inteiros} min`;
  const horas = Math.floor(inteiros / MINUTOS_POR_HORA);
  const resto = String(inteiros % MINUTOS_POR_HORA).padStart(2, '0');
  return `${horas} h ${resto} min`;
}
