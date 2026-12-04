export const ROTA_ENTRAR = '/entrar';
/** A tela Hoje (D5). */
export const ROTA_INICIAL = '/';
/** Quadro dos projetos por fase (D3). */
export const ROTA_PROJETOS = '/projetos';
export const ROTA_CLIENTES = '/clientes';
export const ROTA_CONFIGURACOES = '/configuracoes';
/** Agentes e sessões enviados pelo PC (RF-39). */
export const ROTA_AGENTES = '/agentes';
export const ROTA_SESSOES = '/sessoes';
/** Export JSON (RF-14): exige login, como toda rota fora de `ROTAS_PUBLICAS`. */
export const ROTA_EXPORTAR = '/api/exportar';

/** Recebe o lote do PC; autentica pela chave de sincronia, não pela sessão (ADR-0013). */
export const ROTA_SINCRONIZAR = '/api/sincronizar';

/** Abertas a quem não está logado. Comparação exata: `/entrarx` não é pública. */
const ROTAS_PUBLICAS: ReadonlySet<string> = new Set([ROTA_ENTRAR, '/api/saude', ROTA_SINCRONIZAR]);

/** Retorno do OAuth: precisa estar aberto, porque é nele que a sessão nasce. */
const PREFIXO_AUTH = '/auth/';

function ehPublica(caminho: string): boolean {
  return ROTAS_PUBLICAS.has(caminho) || caminho.startsWith(PREFIXO_AUTH);
}

/**
 * Decide para onde o proxy deve mandar a requisição.
 *
 * Por padrão, toda rota exige login: rota nova nasce protegida, e abrir uma
 * exige incluí-la de propósito em `ROTAS_PUBLICAS`.
 *
 * @param entrada - Caminho pedido e se há sessão válida.
 * @returns O caminho de destino, ou `null` para seguir sem redirecionar.
 */
export function decidirRedirecionamento({
  caminho,
  logado,
}: {
  caminho: string;
  logado: boolean;
}): string | null {
  if (!logado) {
    return ehPublica(caminho) ? null : ROTA_ENTRAR;
  }
  return caminho === ROTA_ENTRAR ? ROTA_INICIAL : null;
}
