import Link from 'next/link';
import type { ReactNode } from 'react';

/**
 * Moldura das telas de um item (cadastro, detalhe, edição): link de volta,
 * título e um painel com o conteúdo.
 *
 * @param props - Título (h1), destino e texto do link de volta, e conteúdo.
 */
export function JanelaMissao({
  titulo,
  voltarPara,
  textoVoltar,
  children,
}: {
  titulo: ReactNode;
  voltarPara: string;
  textoVoltar: string;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 pt-6 pb-28 sm:px-6 lg:py-10">
      <Link
        href={voltarPara}
        className="inline-flex min-h-11 w-fit items-center gap-2 rounded-md text-sm text-texto-suave transition-colors duration-200 hover:text-texto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento"
      >
        <span aria-hidden="true">←</span> {textoVoltar}
      </Link>
      <h1 className="font-display text-[clamp(1.75rem,4vw,2.5rem)] leading-tight font-bold break-words">
        {titulo}
      </h1>
      <div className="entrada-suave rounded-lg border border-borda bg-superficie p-5 sm:p-8">{children}</div>
    </div>
  );
}
