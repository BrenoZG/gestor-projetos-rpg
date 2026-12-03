'use client';

import { useId, useOptimistic, useState, useTransition } from 'react';

import { moverMissao } from '@/acoes/missoes';
import type { ResultadoMovimento } from '@/acoes/missoes-estado';
import { AvisoErro } from '@/componentes/aviso-erro';
import { FASES_PROJETO, ROTULOS_FASE, ehFaseProjeto, type FaseProjeto } from '@/dominio/missoes/campos';

import { CLASSES_CAMPO, CLASSES_ROTULO } from './estilos';

const FALHA_DE_REDE: ResultadoMovimento = {
  ok: false,
  mensagem: 'Não foi possível mudar a fase agora. Confira a conexão e tente de novo.',
};

/**
 * Fase do projeto no detalhe (D3): muda na hora, com a tela otimista e o
 * resultado anunciado ao leitor de tela.
 *
 * @param props - Id, nome (para o anúncio) e fase atual do projeto.
 */
export function FaseDaMissao({ id, nome, fase }: { id: string; nome: string; fase: FaseProjeto }) {
  const [atual, aplicar] = useOptimistic(fase, (_anterior, nova: FaseProjeto) => nova);
  const [, iniciarTransicao] = useTransition();
  const [anuncio, setAnuncio] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const idCampo = useId();

  function mudar(nova: FaseProjeto): void {
    setErro(null);
    iniciarTransicao(async () => {
      aplicar(nova);
      let resultado: ResultadoMovimento;
      try {
        resultado = await moverMissao(id, nova);
      } catch {
        resultado = FALHA_DE_REDE;
      }
      if (resultado.ok) setAnuncio(`${nome}: ${ROTULOS_FASE[nova]}.`);
      else setErro(resultado.mensagem);
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={idCampo} className={CLASSES_ROTULO}>
        Fase
      </label>
      <select
        id={idCampo}
        value={atual}
        onChange={(evento) => {
          if (ehFaseProjeto(evento.target.value)) mudar(evento.target.value);
        }}
        className={`${CLASSES_CAMPO} cursor-pointer sm:max-w-xs`}
      >
        {FASES_PROJETO.map((opcao) => (
          <option key={opcao} value={opcao}>
            {ROTULOS_FASE[opcao]}
          </option>
        ))}
      </select>
      <p role="status" className="sr-only">
        {anuncio}
      </p>
      {erro && <AvisoErro titulo="A fase não foi alterada.">{erro}</AvisoErro>}
    </div>
  );
}
