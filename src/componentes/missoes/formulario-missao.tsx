'use client';

import Link from 'next/link';
import { useActionState, useEffect, useId, useRef, useState } from 'react';

import {
  ESTADO_INICIAL_FORMULARIO,
  type CampoMissao,
  type EstadoFormularioMissao,
} from '@/acoes/missoes-estado';
import { AvisoErro } from '@/componentes/aviso-erro';
import { CLASSES_ACAO_PRINCIPAL, CLASSES_ACAO_SECUNDARIA } from '@/componentes/tela-sistema';
import {
  CAPACIDADES,
  ESTILOS_ARQUITETURAIS,
  LIMITES_MISSAO,
  FASES_PROJETO,
  PRIORIDADES,
  ROTULOS_CAPACIDADE,
  ROTULOS_ESTILO,
  ROTULOS_FASE,
  ROTULOS_PRIORIDADE,
  type Capacidade,
  type EstiloArquitetural,
  type FaseProjeto,
  type Prioridade,
  type TipoProjeto,
} from '@/dominio/missoes/campos';

import { CampoEtiquetas } from './campo-etiquetas';
import { CampoLinks, type LinhaDeLink } from './campo-links';
import { CampoTipo } from './campo-tipo';
import { CLASSES_AJUDA, CLASSES_CAMPO, CLASSES_ROTULO } from './estilos';
import { MensagemErroCampo } from './mensagem-erro-campo';

export type ValoresMissao = {
  tipo: TipoProjeto;
  nome: string;
  descricao: string;
  arquitetura: string;
  estilo: EstiloArquitetural | null;
  capacidades: Capacidade[];
  fase: FaseProjeto;
  prioridade: Prioridade;
  /** `AAAA-MM-DD`, ou vazio sem prazo (o valor do `<input type="date">`). */
  prazo: string;
  /** Id do cliente, ou vazio sem cliente. */
  clienteId: string;
  stacks: string[];
  tags: string[];
  links: LinhaDeLink[];
};

export const VALORES_NOVA_MISSAO: ValoresMissao = {
  tipo: 'dev',
  nome: '',
  descricao: '',
  arquitetura: '',
  estilo: null,
  capacidades: [],
  fase: 'ideia',
  prioridade: 'media',
  prazo: '',
  clienteId: '',
  stacks: [],
  tags: [],
  links: [],
};

/** Ordem dos campos na tela: o foco vai para o primeiro inválido. */
const ORDEM_CAMPOS: readonly CampoMissao[] = [
  'tipo',
  'nome',
  'descricao',
  'stacks',
  'tags',
  'estilo',
  'capacidades',
  'arquitetura',
  'cliente',
  'prioridade',
  'prazo',
  'links',
  'fase',
];

/** Num grupo de opções, o foco vai para a primeira opção do grupo; nos links, para o primeiro endereço. */
const ALVO_DO_FOCO: Partial<Record<CampoMissao, string>> = {
  tipo: 'tipo-dev',
  estilo: `estilo-${ESTILOS_ARQUITETURAIS[0]}`,
  capacidades: `capacidade-${CAPACIDADES[0]}`,
  links: 'links-url-0',
};

/** Opção de escolha (radio ou checkbox) com a borda acesa quando marcada. */
const CLASSES_OPCAO =
  'flex min-h-11 cursor-pointer items-center gap-3 rounded-md border border-borda-campo px-3 py-2 text-sm transition-colors duration-200 hover:border-texto-suave has-checked:border-acento has-checked:bg-acento-suave/40';
const CLASSES_MARCADOR = 'size-4 shrink-0 cursor-pointer accent-acento';

const numero = new Intl.NumberFormat('pt-BR');

type AcaoMissao = (estado: EstadoFormularioMissao, formulario: FormData) => Promise<EstadoFormularioMissao>;

/**
 * Formulário de cadastro e edição de Missão. Os campos são controlados (nada
 * se perde quando o servidor devolve erros), e a validação que vale é a do
 * servidor; aqui só há limites de digitação.
 *
 * O tipo (RN-15) mostra ou esconde a parte técnica; os valores técnicos
 * escondidos ficam guardados e voltam se o tipo voltar a Desenvolvimento.
 * Na edição a fase não aparece: ela muda pelo Quadro e pelo detalhe.
 *
 * @param props - Server Action, modo, valores iniciais, sugestões e textos dos botões.
 */
export function FormularioMissao({
  acao,
  modo,
  inicial,
  sugestoesStacks,
  sugestoesTags,
  clientes,
  rotuloEnviar,
  rotuloEnviando,
  hrefCancelar,
}: {
  acao: AcaoMissao;
  modo: 'criar' | 'editar';
  inicial: ValoresMissao;
  sugestoesStacks: readonly string[];
  sugestoesTags: readonly string[];
  /** Clientes do usuário, em ordem alfabética, para o vínculo opcional. */
  clientes: ReadonlyArray<{ id: string; nome: string }>;
  rotuloEnviar: string;
  rotuloEnviando: string;
  hrefCancelar: string;
}) {
  const [estado, acaoFormulario, pendente] = useActionState(acao, ESTADO_INICIAL_FORMULARIO);
  const [valores, setValores] = useState(inicial);
  const [entendeuPerda, setEntendeuPerda] = useState(false);
  const base = useId();
  const id = (campo: string) => `${base}-${campo}`;
  const avisoGeral = useRef<HTMLDivElement>(null);
  const { erros } = estado;
  const desenvolvimento = valores.tipo === 'dev';
  // RN-16: salvar com um tipo sem parte técnica um projeto que era Software apaga a parte técnica.
  const apagaParteTecnica = modo === 'editar' && inicial.tipo === 'dev' && !desenvolvimento;

  // Depois de um envio com erro, leva o foco ao primeiro campo inválido.
  useEffect(() => {
    const primeiro = ORDEM_CAMPOS.find((campo) => erros[campo]);
    if (primeiro) {
      document.getElementById(`${base}-${ALVO_DO_FOCO[primeiro] ?? primeiro}`)?.focus();
    } else if (estado.mensagem) {
      avisoGeral.current?.focus();
    }
  }, [estado, erros, base]);

  function mudar<Campo extends keyof ValoresMissao>(campo: Campo, valor: ValoresMissao[Campo]): void {
    setValores((anteriores) => ({ ...anteriores, [campo]: valor }));
  }

  const descricaoDe = (campo: CampoMissao, ajuda?: string) =>
    [ajuda, erros[campo] ? id(`${campo}-erro`) : undefined].filter(Boolean).join(' ') || undefined;

  function alternarCapacidade(capacidade: Capacidade, marcada: boolean): void {
    // Mantém a ordem da lista (a mesma da tela), sem repetir.
    const conjunto = new Set(valores.capacidades);
    if (marcada) conjunto.add(capacidade);
    else conjunto.delete(capacidade);
    mudar(
      'capacidades',
      CAPACIDADES.filter((item) => conjunto.has(item)),
    );
  }

  return (
    <form action={acaoFormulario} noValidate className="flex flex-col gap-7">
      {estado.mensagem && (
        <div ref={avisoGeral} tabIndex={-1} className="outline-none">
          <AvisoErro titulo="Não foi salvo.">{estado.mensagem}</AvisoErro>
        </div>
      )}

      <CampoTipo id={id} tipo={valores.tipo} aoMudar={(tipo) => mudar('tipo', tipo)} erro={erros.tipo} />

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
          maxLength={LIMITES_MISSAO.nome.maximo}
          autoComplete="off"
          aria-invalid={erros.nome ? true : undefined}
          aria-describedby={descricaoDe('nome', id('nome-ajuda'))}
          className={CLASSES_CAMPO}
        />
        <p id={id('nome-ajuda')} className={CLASSES_AJUDA}>
          De {LIMITES_MISSAO.nome.minimo} a {LIMITES_MISSAO.nome.maximo} caracteres, único entre os seus
          projetos.
        </p>
        {erros.nome && <MensagemErroCampo id={id('nome-erro')} mensagem={erros.nome} />}
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor={id('descricao')} className={CLASSES_ROTULO}>
          Descrição
        </label>
        <textarea
          id={id('descricao')}
          name="descricao"
          rows={4}
          value={valores.descricao}
          onChange={(evento) => mudar('descricao', evento.target.value)}
          maxLength={LIMITES_MISSAO.descricao.maximo}
          aria-invalid={erros.descricao ? true : undefined}
          aria-describedby={descricaoDe('descricao', id('descricao-ajuda'))}
          className={`${CLASSES_CAMPO} resize-y`}
        />
        <p id={id('descricao-ajuda')} className={CLASSES_AJUDA}>
          O que é o projeto e qual problema ele resolve · {numero.format(valores.descricao.length)} de{' '}
          {numero.format(LIMITES_MISSAO.descricao.maximo)}
        </p>
        {erros.descricao && <MensagemErroCampo id={id('descricao-erro')} mensagem={erros.descricao} />}
      </div>

      <CampoEtiquetas
        id={id('stacks')}
        nome="stacks"
        rotulo={
          desenvolvimento ? (
            'Stacks'
          ) : (
            <>
              Ferramentas <span className="normal-case tracking-normal">(opcional)</span>
            </>
          )
        }
        rotuloLista={desenvolvimento ? 'Stacks adicionadas' : 'Ferramentas adicionadas'}
        exemplo={desenvolvimento ? 'Ex.: Next.js' : 'Ex.: Canva'}
        maximo={desenvolvimento ? LIMITES_MISSAO.stacks.maximo : LIMITES_MISSAO.ferramentas.maximo}
        itens={valores.stacks}
        aoMudar={(stacks) => mudar('stacks', stacks)}
        sugestoes={sugestoesStacks}
        erro={erros.stacks}
      />

      <CampoEtiquetas
        id={id('tags')}
        nome="tags"
        rotulo={
          <>
            Tags <span className="normal-case tracking-normal">(opcional)</span>
          </>
        }
        rotuloLista="Tags adicionadas"
        exemplo="Ex.: Revenda"
        maximo={LIMITES_MISSAO.tags.maximo}
        itens={valores.tags}
        aoMudar={(tags) => mudar('tags', tags)}
        sugestoes={sugestoesTags}
        erro={erros.tags}
      />

      {desenvolvimento && (
        <>
          <fieldset
            className="flex flex-col gap-3"
            aria-invalid={erros.estilo ? true : undefined}
            aria-describedby={descricaoDe('estilo', id('estilo-ajuda'))}
          >
            <legend className={`${CLASSES_ROTULO} mb-2`}>Estilo arquitetural</legend>
            <p id={id('estilo-ajuda')} className={`${CLASSES_AJUDA} -mt-1`}>
              Como o sistema se organiza. Escolha o mais próximo.
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {ESTILOS_ARQUITETURAIS.map((estilo) => (
                <label key={estilo} className={CLASSES_OPCAO}>
                  <input
                    id={id(`estilo-${estilo}`)}
                    type="radio"
                    name="estilo"
                    value={estilo}
                    checked={valores.estilo === estilo}
                    onChange={() => mudar('estilo', estilo)}
                    className={CLASSES_MARCADOR}
                  />
                  <span>{ROTULOS_ESTILO[estilo]}</span>
                </label>
              ))}
            </div>
            {erros.estilo && <MensagemErroCampo id={id('estilo-erro')} mensagem={erros.estilo} />}
          </fieldset>

          <fieldset
            className="flex flex-col gap-3"
            aria-invalid={erros.capacidades ? true : undefined}
            aria-describedby={descricaoDe('capacidades', id('capacidades-ajuda'))}
          >
            <legend className={`${CLASSES_ROTULO} mb-2`}>
              Capacidades <span className="normal-case tracking-normal">(opcional)</span>
            </legend>
            <p id={id('capacidades-ajuda')} className={`${CLASSES_AJUDA} -mt-1`}>
              O que o projeto precisa entregar
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {CAPACIDADES.map((capacidade) => (
                <label key={capacidade} className={CLASSES_OPCAO}>
                  <input
                    id={id(`capacidade-${capacidade}`)}
                    type="checkbox"
                    name="capacidades"
                    value={capacidade}
                    checked={valores.capacidades.includes(capacidade)}
                    onChange={(evento) => alternarCapacidade(capacidade, evento.target.checked)}
                    className={CLASSES_MARCADOR}
                  />
                  <span>{ROTULOS_CAPACIDADE[capacidade]}</span>
                </label>
              ))}
            </div>
            {erros.capacidades && (
              <MensagemErroCampo id={id('capacidades-erro')} mensagem={erros.capacidades} />
            )}
          </fieldset>

          <div className="flex flex-col gap-2">
            <label htmlFor={id('arquitetura')} className={CLASSES_ROTULO}>
              Estrutura e arquitetura
            </label>
            <textarea
              id={id('arquitetura')}
              name="arquitetura"
              rows={6}
              value={valores.arquitetura}
              onChange={(evento) => mudar('arquitetura', evento.target.value)}
              maxLength={LIMITES_MISSAO.arquitetura.maximo}
              aria-invalid={erros.arquitetura ? true : undefined}
              aria-describedby={descricaoDe('arquitetura', id('arquitetura-ajuda'))}
              className={`${CLASSES_CAMPO} resize-y font-mono text-sm`}
            />
            <p id={id('arquitetura-ajuda')} className={CLASSES_AJUDA}>
              Camadas, módulos e decisões, em Markdown · {numero.format(valores.arquitetura.length)} de{' '}
              {numero.format(LIMITES_MISSAO.arquitetura.maximo)}
            </p>
            {erros.arquitetura && (
              <MensagemErroCampo id={id('arquitetura-erro')} mensagem={erros.arquitetura} />
            )}
          </div>
        </>
      )}

      <fieldset className="grid gap-5 sm:grid-cols-3">
        <legend className={`${CLASSES_ROTULO} mb-3`}>Gestão</legend>
        <div className="flex flex-col gap-2">
          <label htmlFor={id('cliente')} className={CLASSES_ROTULO}>
            Cliente <span className="normal-case tracking-normal">(opcional)</span>
          </label>
          <select
            id={id('cliente')}
            name="clienteId"
            value={valores.clienteId}
            onChange={(evento) => mudar('clienteId', evento.target.value)}
            aria-invalid={erros.cliente ? true : undefined}
            aria-describedby={descricaoDe('cliente')}
            className={`${CLASSES_CAMPO} cursor-pointer`}
          >
            <option value="">Sem cliente</option>
            {clientes.map((cliente) => (
              <option key={cliente.id} value={cliente.id}>
                {cliente.nome}
              </option>
            ))}
          </select>
          {erros.cliente && <MensagemErroCampo id={id('cliente-erro')} mensagem={erros.cliente} />}
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor={id('prioridade')} className={CLASSES_ROTULO}>
            Prioridade
          </label>
          <select
            id={id('prioridade')}
            name="prioridade"
            value={valores.prioridade}
            onChange={(evento) => mudar('prioridade', evento.target.value as Prioridade)}
            aria-invalid={erros.prioridade ? true : undefined}
            aria-describedby={descricaoDe('prioridade')}
            className={`${CLASSES_CAMPO} cursor-pointer`}
          >
            {PRIORIDADES.map((prioridade) => (
              <option key={prioridade} value={prioridade}>
                {ROTULOS_PRIORIDADE[prioridade]}
              </option>
            ))}
          </select>
          {erros.prioridade && <MensagemErroCampo id={id('prioridade-erro')} mensagem={erros.prioridade} />}
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor={id('prazo')} className={CLASSES_ROTULO}>
            Prazo <span className="normal-case tracking-normal">(opcional)</span>
          </label>
          <input
            id={id('prazo')}
            name="prazo"
            type="date"
            value={valores.prazo}
            onChange={(evento) => mudar('prazo', evento.target.value)}
            aria-invalid={erros.prazo ? true : undefined}
            aria-describedby={descricaoDe('prazo')}
            className={CLASSES_CAMPO}
          />
          {erros.prazo && <MensagemErroCampo id={id('prazo-erro')} mensagem={erros.prazo} />}
        </div>
      </fieldset>

      <CampoLinks
        prefixo={id('links')}
        linhas={valores.links}
        aoMudar={(links) => mudar('links', links)}
        erro={erros.links}
      />

      {modo === 'criar' && (
        <div className="flex flex-col gap-2">
          <label htmlFor={id('fase')} className={CLASSES_ROTULO}>
            Fase inicial
          </label>
          <select
            id={id('fase')}
            name="fase"
            value={valores.fase}
            onChange={(evento) => mudar('fase', evento.target.value as FaseProjeto)}
            aria-invalid={erros.fase ? true : undefined}
            aria-describedby={descricaoDe('fase')}
            className={`${CLASSES_CAMPO} cursor-pointer`}
          >
            {FASES_PROJETO.map((fase) => (
              <option key={fase} value={fase}>
                {ROTULOS_FASE[fase]}
              </option>
            ))}
          </select>
          {erros.fase && <MensagemErroCampo id={id('fase-erro')} mensagem={erros.fase} />}
        </div>
      )}

      {apagaParteTecnica && (
        <div className="flex flex-col gap-3 rounded-md border border-atencao/70 bg-superficie-alta p-4">
          <p id={id('aviso-perda')} className="text-sm text-texto">
            Ao salvar com este tipo, o estilo, as capacidades e a arquitetura deste projeto serão apagados.
          </p>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-texto">
            <input
              type="checkbox"
              checked={entendeuPerda}
              onChange={(evento) => setEntendeuPerda(evento.target.checked)}
              aria-describedby={id('aviso-perda')}
              className={CLASSES_MARCADOR}
            />
            Entendi
          </label>
        </div>
      )}

      <div className="flex flex-wrap gap-3 border-t border-borda pt-6">
        <button
          type="submit"
          disabled={pendente || (apagaParteTecnica && !entendeuPerda)}
          className={`${CLASSES_ACAO_PRINCIPAL} disabled:opacity-70 ${pendente ? 'disabled:cursor-wait' : 'disabled:cursor-not-allowed'}`}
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
