'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { ehDestinoAtual, type DestinoNavegacao } from '@/dominio/acesso/navegacao';
import { ROTA_CLIENTES, ROTA_CONFIGURACOES, ROTA_INICIAL, ROTA_PROJETOS } from '@/dominio/acesso/rotas';

type Icone = 'hoje' | 'projetos' | 'tarefas' | 'clientes' | 'tags' | 'mais';

type Destino = DestinoNavegacao & { rotulo: string; icone: Icone };

const HOJE: Destino = { href: ROTA_INICIAL, rotulo: 'Hoje', icone: 'hoje', prefixos: [] };
const PROJETOS: Destino = {
  href: ROTA_PROJETOS,
  rotulo: 'Projetos',
  icone: 'projetos',
  prefixos: ['/missoes'],
};
const TAREFAS: Destino = { href: '/atualizacoes', rotulo: 'Tarefas', icone: 'tarefas', prefixos: [] };
const CLIENTES: Destino = { href: ROTA_CLIENTES, rotulo: 'Clientes', icone: 'clientes', prefixos: [] };
const TAGS: Destino = { href: '/tags', rotulo: 'Tags', icone: 'tags', prefixos: [] };

/** Barra lateral (desktop): todos os destinos. */
const DESTINOS_LATERAIS: readonly Destino[] = [
  HOJE,
  PROJETOS,
  TAREFAS,
  CLIENTES,
  TAGS,
  { href: ROTA_CONFIGURACOES, rotulo: 'Configurações', icone: 'mais', prefixos: [] },
];

/** Barra inferior (celular): no máximo 5 itens; Tags e Sair ficam em "Mais". */
const DESTINOS_INFERIORES: readonly Destino[] = [
  HOJE,
  PROJETOS,
  TAREFAS,
  CLIENTES,
  { href: ROTA_CONFIGURACOES, rotulo: 'Mais', icone: 'mais', prefixos: ['/tags'] },
];

const TRACOS: Record<Icone, string> = {
  hoje: 'M12 3v2m0 14v2m9-9h-2M5 12H3m15.4-6.4-1.4 1.4M7 17l-1.4 1.4m12.8 0L17 17M7 7 5.6 5.6M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  projetos: 'M4 5h4v14H4zM10 5h4v9h-4zM16 5h4v6h-4z',
  tarefas: 'm4 7 2 2 4-4M4 17l2 2 4-4M14 7h6M14 17h6',
  clientes:
    'M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM21 19v-1a4 4 0 0 0-3-3.9M16 3.1a3.5 3.5 0 0 1 0 6.8',
  tags: 'M3 12V4h8l9 9-8 8-9-9ZM7.5 7.5h.01',
  mais: 'M5 12h.01M12 12h.01M19 12h.01',
};

function IconeDestino({ icone }: { icone: Icone }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={icone === 'mais' ? 3 : 1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5 shrink-0"
    >
      <path d={TRACOS[icone]} />
    </svg>
  );
}

const FOCO = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento';

/**
 * Navegação lateral do desktop. A página atual leva `aria-current`, que o
 * leitor de tela anuncia, e é marcada por fundo e barra à esquerda (não só cor).
 */
export function NavegacaoLateral() {
  const caminho = usePathname();
  return (
    <nav aria-label="Principal">
      <ul className="flex flex-col gap-1">
        {DESTINOS_LATERAIS.map((destino) => {
          const atual = ehDestinoAtual(caminho, destino);
          return (
            <li key={destino.href}>
              <Link
                href={destino.href}
                aria-current={atual ? 'page' : undefined}
                className={`flex min-h-11 items-center gap-3 rounded-md border-l-2 px-3 text-sm transition-colors duration-200 ${FOCO} ${
                  atual
                    ? 'border-acento bg-superficie-alta font-semibold text-texto'
                    : 'border-transparent text-texto-suave hover:bg-superficie hover:text-texto'
                }`}
              >
                <IconeDestino icone={destino.icone} />
                {destino.rotulo}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/**
 * Barra inferior do celular, fixa e ao alcance do polegar. Cada item tem ícone e
 * texto (ícone sozinho não diz o destino) e área de toque de pelo menos 44 px.
 */
export function NavegacaoInferior() {
  const caminho = usePathname();
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-borda bg-fundo/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
    >
      <ul className="grid grid-cols-5">
        {DESTINOS_INFERIORES.map((destino) => {
          const atual = ehDestinoAtual(caminho, destino);
          return (
            <li key={destino.href}>
              <Link
                href={destino.href}
                aria-current={atual ? 'page' : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-1 text-xs transition-colors duration-200 ${FOCO} ${
                  atual ? 'font-semibold text-acento' : 'text-texto-suave hover:text-texto'
                }`}
              >
                <IconeDestino icone={destino.icone} />
                {destino.rotulo}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
