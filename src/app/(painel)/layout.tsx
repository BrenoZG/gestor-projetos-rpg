import Link from 'next/link';

import { sair } from '@/acoes/sessao';
import { ConteudoPrincipal } from '@/componentes/conteudo-principal';
import { NavegacaoInferior, NavegacaoLateral } from '@/componentes/navegacao-principal';
import { ROTA_INICIAL } from '@/dominio/acesso/rotas';

/**
 * Casca das telas do Painel (usuário logado): barra lateral fixa no desktop e
 * barra inferior no celular. O conteúdo ocupa o resto da largura.
 *
 * @param props - Tela ativa.
 */
export default function LayoutPainel({ children }: LayoutProps<'/'>) {
  return (
    <div className="flex min-h-dvh">
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-8 border-r border-borda bg-superficie/40 px-3 py-6 lg:flex">
        <Link
          href={ROTA_INICIAL}
          className="rounded-md px-3 font-display text-lg leading-tight font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento"
        >
          Painel de Trabalho
          <span className="block text-sm font-normal text-texto-suave">e Gestão</span>
        </Link>
        <NavegacaoLateral />
        <form action={sair} className="mt-auto">
          <button
            type="submit"
            className="flex min-h-11 w-full cursor-pointer items-center rounded-md px-3 text-sm text-texto-suave transition-colors duration-200 hover:bg-superficie hover:text-texto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento"
          >
            Sair
          </button>
        </form>
      </aside>
      <ConteudoPrincipal className="flex min-w-0 flex-1 flex-col">{children}</ConteudoPrincipal>
      <NavegacaoInferior />
    </div>
  );
}
