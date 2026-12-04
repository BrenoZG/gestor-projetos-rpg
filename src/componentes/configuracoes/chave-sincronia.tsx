'use client';

import { useId, useRef, useState, useTransition } from 'react';

import { gerarChave, revogarChaveAtiva } from '@/acoes/sincronia';
import { ESTADO_INICIAL_CHAVE, type EstadoChaveSincronia } from '@/acoes/sincronia-estado';
import { AvisoErro } from '@/componentes/aviso-erro';
import { CLASSES_ACAO_PRINCIPAL, CLASSES_ACAO_SECUNDARIA } from '@/componentes/tela-sistema';

const CLASSES_PERIGO =
  'inline-flex min-h-12 cursor-pointer items-center justify-center rounded-md border border-negativo px-6 font-display font-bold text-texto transition-colors duration-200 enabled:hover:bg-negativo/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-negativo disabled:cursor-wait disabled:opacity-70';

/**
 * Seção Sincronia das Configurações (RF-35, ADR-0013): gera, mostra uma única
 * vez e revoga a chave que o PC usa para enviar as fotografias.
 *
 * A chave só existe na memória desta página, logo depois de gerada: recarregar
 * a página a esconde para sempre (o banco guarda só o hash).
 *
 * @param props - Situação da chave já formatada pelo servidor (datas em São Paulo).
 */
export function ChaveSincronia({ temChaveAtiva, situacao }: { temChaveAtiva: boolean; situacao: string }) {
  const [estado, setEstado] = useState<EstadoChaveSincronia>(ESTADO_INICIAL_CHAVE);
  const [copiada, setCopiada] = useState(false);
  const [pendente, iniciar] = useTransition();
  const dialogo = useRef<HTMLDialogElement>(null);
  const base = useId();

  function aoGerar() {
    setCopiada(false);
    iniciar(async () => setEstado(await gerarChave()));
  }

  function aoRevogar() {
    dialogo.current?.close();
    iniciar(async () => setEstado(await revogarChaveAtiva()));
  }

  async function aoCopiar(chave: string) {
    try {
      await navigator.clipboard.writeText(chave);
      setCopiada(true);
    } catch {
      setCopiada(false);
    }
  }

  return (
    <section
      aria-labelledby={`${base}-titulo`}
      className="flex flex-col gap-3 rounded-lg border border-borda bg-superficie p-5"
    >
      <h2 id={`${base}-titulo`} className="font-display text-lg font-bold">
        Sincronia com o PC
      </h2>
      <p className="text-sm text-texto-suave">
        O PC envia o estado dos projetos, as sessões e os agentes com uma chave pessoal. Ela só serve para
        isso e pode ser revogada a qualquer momento.
      </p>
      <p className="text-sm text-texto">{situacao}</p>

      {estado.tipo === 'gerada' ? (
        <div className="flex flex-col gap-2 rounded-md border border-acento bg-fundo p-4">
          <label htmlFor={`${base}-chave`} className="text-sm font-bold text-texto">
            Sua chave nova (aparece só agora)
          </label>
          <input
            id={`${base}-chave`}
            readOnly
            value={estado.chave}
            onFocus={(evento) => evento.currentTarget.select()}
            className="min-h-12 w-full rounded-md border border-borda-campo bg-superficie px-3 font-mono text-sm text-texto"
          />
          <p className="text-sm text-texto-suave">
            Guarde no arquivo de ambiente do DevNine Agent, na variável <code>SINCRONIA_CHAVE</code>. Ao sair
            desta página ela não aparece mais; se perder, gere outra.
          </p>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={() => aoCopiar(estado.chave)}
              className={`${CLASSES_ACAO_SECUNDARIA} w-full sm:w-fit`}
            >
              Copiar chave
            </button>
            <p role="status" className="text-sm text-texto">
              {copiada ? 'Chave copiada.' : ''}
            </p>
          </div>
        </div>
      ) : null}

      {estado.tipo === 'revogada' ? (
        <p role="status" className="text-sm text-texto">
          Chave revogada. O próximo envio do PC será recusado.
        </p>
      ) : null}

      {estado.tipo === 'erro' ? <AvisoErro titulo="Falhou.">{estado.mensagem}</AvisoErro> : null}

      <div className="flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          onClick={aoGerar}
          disabled={pendente}
          aria-describedby={temChaveAtiva ? `${base}-aviso-troca` : undefined}
          className={`${CLASSES_ACAO_PRINCIPAL} w-full disabled:cursor-wait disabled:opacity-70 sm:w-fit`}
        >
          {pendente ? 'Aguarde…' : temChaveAtiva ? 'Gerar nova chave' : 'Gerar chave'}
        </button>
        {temChaveAtiva && estado.tipo !== 'revogada' ? (
          <button
            type="button"
            disabled={pendente}
            onClick={() => dialogo.current?.showModal()}
            className={`${CLASSES_PERIGO} w-full sm:w-fit`}
          >
            Revogar chave
          </button>
        ) : null}
      </div>
      {temChaveAtiva ? (
        <p id={`${base}-aviso-troca`} className="text-sm text-texto-suave">
          Gerar uma nova chave revoga a atual.
        </p>
      ) : null}

      <dialog
        ref={dialogo}
        aria-labelledby={`${base}-dialogo-titulo`}
        aria-describedby={`${base}-dialogo-texto`}
        className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-md border border-negativo bg-superficie p-0 text-texto backdrop:bg-black/70"
      >
        <div className="flex flex-col gap-4 p-6">
          <h3 id={`${base}-dialogo-titulo`} className="font-display text-lg font-bold">
            Revogar a chave de sincronia?
          </h3>
          <p id={`${base}-dialogo-texto`} className="text-sm text-texto-suave">
            O PC deixa de conseguir enviar até você gerar e guardar uma chave nova. O que já foi enviado
            continua aqui.
          </p>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              autoFocus
              onClick={() => dialogo.current?.close()}
              className={CLASSES_ACAO_SECUNDARIA}
            >
              Cancelar
            </button>
            <button type="button" onClick={aoRevogar} className={CLASSES_PERIGO}>
              Revogar
            </button>
          </div>
        </div>
      </dialog>
    </section>
  );
}
