import { ROTA_INICIAL } from './rotas';

/** Destino da navegação principal: a rota e outras que pertencem a ele. */
export type DestinoNavegacao = {
  href: string;
  /** Outras rotas que pertencem a este destino (ex.: o detalhe de um projeto). */
  prefixos: readonly string[];
};

const dentroDe = (caminho: string, base: string) => caminho === base || caminho.startsWith(`${base}/`);

/**
 * Diz se o caminho atual pertence ao destino: igual ao `href`, dentro dele
 * (exceto a raiz, que conteria tudo) ou dentro de um dos prefixos extras.
 *
 * @param caminho - `pathname` atual.
 * @param destino - Destino da navegação.
 * @returns `true` se o destino deve aparecer como a página atual.
 */
export function ehDestinoAtual(caminho: string, { href, prefixos }: DestinoNavegacao): boolean {
  if (caminho === href) return true;
  if (href !== ROTA_INICIAL && dentroDe(caminho, href)) return true;
  return prefixos.some((prefixo) => dentroDe(caminho, prefixo));
}
