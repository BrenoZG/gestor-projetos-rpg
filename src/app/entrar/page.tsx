import type { Metadata } from 'next';
import { Suspense } from 'react';

import type { MotivoRecusa } from '@/dominio/acesso/retorno-oauth';
import { VALIDADE_MAXIMA_SESSAO_SEGUNDOS } from '@/dominio/acesso/sessao';

import { AvisoErro } from '@/componentes/aviso-erro';
import { ConteudoPrincipal } from '@/componentes/conteudo-principal';
import { TrazerParaVista } from '@/componentes/trazer-para-vista';

import { BotaoEntrarGithub } from './botao-entrar-github';

export const metadata: Metadata = { title: 'Entrar' };

type Mensagem = { titulo: string; texto: string };

/** Motivos que chegam em `?erro=`: recusas do login e o fim da validade da sessão. */
type MotivoAviso = MotivoRecusa | 'sessao-expirada';

const HORAS_DE_VALIDADE = VALIDADE_MAXIMA_SESSAO_SEGUNDOS / 3600;

/** Mensagens por motivo. O parâmetro da URL só escolhe uma delas; nunca é exibido. */
const MENSAGENS_RECUSA: Readonly<Record<MotivoAviso, Mensagem>> = {
  'sessao-expirada': {
    titulo: 'Sessão encerrada.',
    texto: `Por segurança, cada login vale por ${HORAS_DE_VALIDADE} horas. Entre de novo para continuar.`,
  },
  'acesso-negado': {
    titulo: 'Acesso recusado.',
    texto: 'Esta conta do GitHub não tem acesso a este sistema.',
  },
  'falha-login': {
    titulo: 'Login não concluído.',
    texto: 'Não foi possível concluir o login. Tente de novo.',
  },
};

/** O que o Painel reúne, para quem chega à tela de entrada. */
const DESTAQUES = ['Projetos por fase', 'Tarefas com prazo', 'Clientes', 'Foco do dia'] as const;

function lerMensagem(erro: string | string[] | undefined): Mensagem | null {
  return typeof erro === 'string' && Object.hasOwn(MENSAGENS_RECUSA, erro)
    ? MENSAGENS_RECUSA[erro as MotivoAviso]
    : null;
}

/**
 * Aviso escolhido pelo `?erro=` da URL. Fica atrás de um `<Suspense>`: o resto
 * da tela não depende da URL e é o mesmo para todo link que leva a `/entrar`.
 * No celular, ele fica abaixo da dobra; `TrazerParaVista` rola até ele.
 */
async function AvisoDaUrl({ searchParams }: Pick<PageProps<'/entrar'>, 'searchParams'>) {
  const mensagem = lerMensagem((await searchParams).erro);
  return (
    mensagem && (
      <TrazerParaVista>
        <AvisoErro titulo={mensagem.titulo}>{mensagem.texto}</AvisoErro>
      </TrazerParaVista>
    )
  );
}

/**
 * Tela de entrada: o nome do Painel e o que ele reúne à esquerda; o acesso
 * pelo GitHub à direita. No celular, empilha com o acesso logo abaixo do nome.
 *
 * @param props - `searchParams.erro` traz o motivo de uma recusa anterior.
 * @returns Página de login.
 */
export default function PaginaEntrar({ searchParams }: PageProps<'/entrar'>) {
  return (
    <ConteudoPrincipal className="mx-auto grid min-h-dvh w-full max-w-6xl grid-cols-[minmax(0,1fr)] items-center gap-10 px-4 py-12 sm:px-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-16 lg:px-16">
      <header className="entrada-suave flex flex-col items-start gap-5">
        <h1 className="font-display text-[clamp(2rem,7vw,3.5rem)] leading-[1.05] font-extrabold">
          Painel de Trabalho
          <span className="block text-texto-suave">e Gestão</span>
        </h1>
        <p className="max-w-xl text-base leading-relaxed text-texto-suave sm:text-lg">
          Tudo o que você faz em um só lugar: projetos da ideia à produção, tarefas com prazo, clientes e o
          que precisa da sua atenção hoje.
        </p>
        <ul className="flex flex-wrap gap-2" aria-label="O que o Painel reúne">
          {DESTAQUES.map((destaque) => (
            <li
              key={destaque}
              className="rounded-full border border-borda-forte bg-superficie px-3 py-1.5 text-sm text-texto-suave"
            >
              {destaque}
            </li>
          ))}
        </ul>
      </header>

      <section
        aria-labelledby="titulo-entrar"
        className="flex w-full flex-col gap-6 rounded-lg border border-borda bg-superficie p-6 sm:p-8 lg:max-w-md lg:justify-self-end"
      >
        <div className="flex flex-col gap-2">
          <h2 id="titulo-entrar" className="font-display text-2xl font-bold">
            Entrar
          </h2>
          <p className="text-base text-texto-suave">
            Use a sua conta do GitHub. O acesso é só do dono do Painel.
          </p>
        </div>

        <Suspense fallback={null}>
          <AvisoDaUrl searchParams={searchParams} />
        </Suspense>

        <BotaoEntrarGithub />

        <p className="text-sm leading-relaxed text-texto-tenue">
          Autenticação pelo GitHub · nenhuma senha é guardada aqui
        </p>
      </section>
    </ConteudoPrincipal>
  );
}
