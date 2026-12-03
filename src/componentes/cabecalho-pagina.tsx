import type { ReactNode } from 'react';

/**
 * Cabeçalho comum das telas do Painel: título, uma linha de contexto e a ação
 * principal da tela (opcional), que desce para baixo do título no celular.
 *
 * @param props - Título, descrição e ação.
 */
export function CabecalhoPagina({
  titulo,
  descricao,
  acao,
}: {
  titulo: string;
  descricao: string;
  acao?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex flex-col gap-1.5">
        <h1 className="font-display text-[clamp(1.75rem,4vw,2.5rem)] leading-tight font-bold">{titulo}</h1>
        <p className="max-w-2xl text-base text-texto-suave">{descricao}</p>
      </div>
      {acao}
    </div>
  );
}

/** Margens de toda tela do Painel; o celular ganha espaço embaixo para a barra fixa. */
export const CLASSES_PAGINA = 'flex flex-1 flex-col gap-8 px-4 pt-6 pb-28 sm:px-6 lg:px-10 lg:py-10';
