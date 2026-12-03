'use client';

import Link from 'next/link';
import { useActionState, useEffect, useId, useRef, useState } from 'react';

import {
  ESTADO_INICIAL_CLIENTE,
  type CampoCliente,
  type EstadoFormularioCliente,
} from '@/acoes/clientes-estado';
import { AvisoErro } from '@/componentes/aviso-erro';
import { CLASSES_AJUDA, CLASSES_CAMPO, CLASSES_ROTULO } from '@/componentes/missoes/estilos';
import { MensagemErroCampo } from '@/componentes/missoes/mensagem-erro-campo';
import { CLASSES_ACAO_PRINCIPAL, CLASSES_ACAO_SECUNDARIA } from '@/componentes/tela-sistema';
import { LIMITES_CLIENTE } from '@/dominio/clientes/campos';

type AcaoCliente = (
  estado: EstadoFormularioCliente,
  formulario: FormData,
) => Promise<EstadoFormularioCliente>;

export type ValoresCliente = Record<CampoCliente, string>;

export const VALORES_NOVO_CLIENTE: ValoresCliente = { nome: '', empresa: '', contato: '', observacoes: '' };

/** Ordem dos campos na tela: o foco vai para o primeiro inválido. */
const ORDEM_CAMPOS: readonly CampoCliente[] = ['nome', 'empresa', 'contato', 'observacoes'];

/**
 * Formulário de Cliente (D6), para cadastrar e editar. Só o nome é
 * obrigatório; o contato é um campo só (e-mail ou telefone). A validação que
 * vale é a do servidor; aqui só há limites de digitação.
 *
 * @param props - Server Action, valores iniciais, textos do botão e destino do cancelar.
 */
export function FormularioCliente({
  acao,
  inicial,
  rotuloEnviar,
  rotuloEnviando,
  hrefCancelar,
}: {
  acao: AcaoCliente;
  inicial: ValoresCliente;
  rotuloEnviar: string;
  rotuloEnviando: string;
  hrefCancelar: string;
}) {
  const [estado, acaoFormulario, pendente] = useActionState(acao, ESTADO_INICIAL_CLIENTE);
  const [valores, setValores] = useState(inicial);
  const base = useId();
  const id = (campo: string) => `${base}-${campo}`;
  const avisoGeral = useRef<HTMLDivElement>(null);
  const { erros } = estado;

  // Depois de um envio com erro, leva o foco ao primeiro campo inválido.
  useEffect(() => {
    const primeiro = ORDEM_CAMPOS.find((campo) => erros[campo]);
    if (primeiro) document.getElementById(id(primeiro))?.focus();
    else if (estado.mensagem) avisoGeral.current?.focus();
    // `id` deriva de `base`, estável entre renderizações.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estado, erros, base]);

  const descricaoDe = (campo: CampoCliente, ajuda?: string) =>
    [ajuda, erros[campo] ? id(`${campo}-erro`) : undefined].filter(Boolean).join(' ') || undefined;

  const mudar = (campo: CampoCliente, valor: string) => setValores({ ...valores, [campo]: valor });

  return (
    <form action={acaoFormulario} noValidate className="flex flex-col gap-5">
      {estado.mensagem && (
        <div ref={avisoGeral} tabIndex={-1} className="outline-none">
          <AvisoErro titulo="Não foi salvo.">{estado.mensagem}</AvisoErro>
        </div>
      )}

      <div className="flex flex-col gap-2">
        <label htmlFor={id('nome')} className={CLASSES_ROTULO}>
          Nome
        </label>
        <input
          id={id('nome')}
          name="nome"
          type="text"
          value={valores.nome}
          onChange={(evento) => mudar('nome', evento.target.value)}
          maxLength={LIMITES_CLIENTE.nome.maximo}
          autoComplete="off"
          aria-invalid={erros.nome ? true : undefined}
          aria-describedby={descricaoDe('nome')}
          className={CLASSES_CAMPO}
        />
        {erros.nome && <MensagemErroCampo id={id('nome-erro')} mensagem={erros.nome} />}
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <label htmlFor={id('empresa')} className={CLASSES_ROTULO}>
            Empresa <span className="normal-case tracking-normal">(opcional)</span>
          </label>
          <input
            id={id('empresa')}
            name="empresa"
            type="text"
            value={valores.empresa}
            onChange={(evento) => mudar('empresa', evento.target.value)}
            maxLength={LIMITES_CLIENTE.empresa.maximo}
            autoComplete="off"
            aria-invalid={erros.empresa ? true : undefined}
            aria-describedby={descricaoDe('empresa')}
            className={CLASSES_CAMPO}
          />
          {erros.empresa && <MensagemErroCampo id={id('empresa-erro')} mensagem={erros.empresa} />}
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor={id('contato')} className={CLASSES_ROTULO}>
            Contato <span className="normal-case tracking-normal">(opcional)</span>
          </label>
          <input
            id={id('contato')}
            name="contato"
            type="text"
            value={valores.contato}
            onChange={(evento) => mudar('contato', evento.target.value)}
            maxLength={LIMITES_CLIENTE.contato.maximo}
            autoComplete="off"
            aria-invalid={erros.contato ? true : undefined}
            aria-describedby={descricaoDe('contato', id('contato-ajuda'))}
            className={CLASSES_CAMPO}
          />
          <p id={id('contato-ajuda')} className={CLASSES_AJUDA}>
            E-mail ou telefone. Na lista, aparece mascarado.
          </p>
          {erros.contato && <MensagemErroCampo id={id('contato-erro')} mensagem={erros.contato} />}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor={id('observacoes')} className={CLASSES_ROTULO}>
          Observações <span className="normal-case tracking-normal">(opcional)</span>
        </label>
        <textarea
          id={id('observacoes')}
          name="observacoes"
          rows={4}
          value={valores.observacoes}
          onChange={(evento) => mudar('observacoes', evento.target.value)}
          maxLength={LIMITES_CLIENTE.observacoes.maximo}
          aria-invalid={erros.observacoes ? true : undefined}
          aria-describedby={descricaoDe('observacoes', id('observacoes-ajuda'))}
          className={`${CLASSES_CAMPO} resize-y`}
        />
        <p id={id('observacoes-ajuda')} className={CLASSES_AJUDA}>
          Como trabalham, o que combinaram. Não guarde documentos (CPF, RG) aqui.
        </p>
        {erros.observacoes && <MensagemErroCampo id={id('observacoes-erro')} mensagem={erros.observacoes} />}
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={pendente}
          className={`${CLASSES_ACAO_PRINCIPAL} disabled:cursor-wait disabled:opacity-70`}
        >
          {pendente ? rotuloEnviando : rotuloEnviar}
        </button>
        <Link href={hrefCancelar} className={CLASSES_ACAO_SECUNDARIA}>
          Cancelar
        </Link>
      </div>
    </form>
  );
}
