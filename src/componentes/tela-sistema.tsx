import type { ReactNode } from 'react';

import { ConteudoPrincipal } from './conteudo-principal';

/**
 * Tela cheia de aviso (erro, vazio, página não encontrada): um painel com a
 * mensagem e as ações.
 *
 * @param props - Rótulo do topo, título, texto e ações (links ou botões).
 */
export function TelaSistema({
  rotulo,
  titulo,
  children,
  acoes,
}: {
  rotulo: string;
  titulo: string;
  children: ReactNode;
  acoes: ReactNode;
}) {
  return (
    <ConteudoPrincipal className="flex min-h-dvh items-center justify-center px-4 py-12 sm:px-8">
      <section className="flex w-full max-w-xl flex-col gap-5 rounded-lg border border-borda bg-superficie p-6 sm:p-10">
        <span className="text-xs font-semibold tracking-wide text-texto-suave uppercase">{rotulo}</span>
        <h1 className="font-display text-[clamp(1.5rem,5vw,2.25rem)] leading-tight font-bold">{titulo}</h1>
        <div className="text-base leading-relaxed text-texto-suave">{children}</div>
        <div className="flex flex-wrap gap-3 pt-2">{acoes}</div>
      </section>
    </ConteudoPrincipal>
  );
}

export const CLASSES_ACAO_PRINCIPAL =
  'inline-flex min-h-12 cursor-pointer items-center justify-center rounded-md bg-acento-solido px-6 font-display font-bold text-acento-contraste enabled:hover:bg-acento-forte focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-acento';

/** Classes da ação secundária. */
export const CLASSES_ACAO_SECUNDARIA =
  'inline-flex min-h-12 cursor-pointer items-center justify-center rounded-md border border-borda-campo px-6 text-texto-suave transition-colors duration-200 hover:border-texto-suave hover:text-texto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento';
