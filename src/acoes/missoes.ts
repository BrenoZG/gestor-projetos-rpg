'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

import type { EstadoFormularioMissao, ResultadoMovimento } from '@/acoes/missoes-estado';
import { mensagemDoErroDoBanco, validarFormularioMissao } from '@/acoes/missoes-validacao';
import { clienteComSessao, ehIdValido } from '@/acoes/checagens';
import { apagarMissao, ErroDeMissao, fixarEmHoje, mudarFaseDaMissao, salvarMissao } from '@/dados/missoes';
import { ROTA_INICIAL, ROTA_PROJETOS } from '@/dominio/acesso/rotas';
import { ehFaseProjeto } from '@/dominio/missoes/campos';
import { registrarEvento } from '@/lib/log';

/**
 * Server Actions das Missões. Cada uma é alcançável por um POST direto, então
 * todas conferem a sessão e validam a entrada antes de tocar no banco; o RLS
 * garante que só as Missões do próprio usuário sejam alteradas.
 */

/** SQLSTATEs que são erro de uso (a tela explica), não falha a investigar. */
const ERROS_ESPERADOS = new Set(['23505', 'P0002']);

const MISSAO_INEXISTENTE: EstadoFormularioMissao = { erros: {}, mensagem: 'Este projeto não existe mais.' };

function lerFormulario(formulario: FormData): Record<string, unknown> {
  return {
    tipo: formulario.get('tipo'),
    nome: formulario.get('nome'),
    descricao: formulario.get('descricao'),
    arquitetura: formulario.get('arquitetura'),
    estilo: formulario.get('estilo'),
    capacidades: formulario.getAll('capacidades'),
    fase: formulario.get('fase'),
    prioridade: formulario.get('prioridade'),
    prazo: formulario.get('prazo'),
    clienteId: formulario.get('clienteId'),
    stacks: formulario.getAll('stacks'),
    tags: formulario.getAll('tags'),
    link_url: formulario.getAll('link_url'),
    link_titulo: formulario.getAll('link_titulo'),
  };
}

async function gravar(id: string | null, formulario: FormData): Promise<EstadoFormularioMissao> {
  const supabase = await clienteComSessao();
  const validacao = validarFormularioMissao(lerFormulario(formulario), id === null ? 'criar' : 'editar');
  if (!validacao.ok) return { erros: validacao.erros, mensagem: null };

  const resultado = await salvarMissao(supabase, id, validacao.dados);
  if (!resultado.ok) {
    if (!ERROS_ESPERADOS.has(resultado.codigo ?? '')) {
      registrarEvento('erro', 'supabase_falhou', {
        operacao: 'salvar_missao',
        codigo: resultado.codigo ?? 'desconhecido',
      });
    }
    const { campo, mensagem } = mensagemDoErroDoBanco(resultado.codigo);
    return campo ? { erros: { [campo]: mensagem }, mensagem: null } : { erros: {}, mensagem };
  }

  revalidatePath(ROTA_INICIAL, 'layout');
  redirect(`/missoes/${resultado.id}`);
}

/**
 * Cadastra uma Missão (RF-01) e abre o detalhe dela.
 *
 * @param _estadoAnterior - Estado do envio anterior (exigido pelo `useActionState`).
 * @param formulario - Campos do formulário de Missão.
 * @returns Erros a exibir; em caso de sucesso, redireciona e não retorna.
 */
export async function criarMissao(
  _estadoAnterior: EstadoFormularioMissao,
  formulario: FormData,
): Promise<EstadoFormularioMissao> {
  return gravar(null, formulario);
}

/**
 * Edita uma Missão (RF-03), inclusive o tipo (RN-16). O status não muda por
 * aqui: só pelo Quadro (RF-20) e pela ficha.
 *
 * @param id - Missão a editar (ligado com `.bind`; validado aqui, pois vem do cliente).
 * @param _estadoAnterior - Estado do envio anterior.
 * @param formulario - Campos do formulário de Missão.
 * @returns Erros a exibir; em caso de sucesso, redireciona e não retorna.
 */
export async function editarMissao(
  id: string,
  _estadoAnterior: EstadoFormularioMissao,
  formulario: FormData,
): Promise<EstadoFormularioMissao> {
  if (!ehIdValido(id)) return MISSAO_INEXISTENTE;
  return gravar(id, formulario);
}

/**
 * Exclui uma Missão (RF-04) e volta ao Quadro. Excluir o que já não existe
 * também volta ao Quadro: o resultado final é o mesmo.
 *
 * @param id - Missão a excluir (ligado com `.bind`; validado aqui).
 * @throws {ErroDeMissao} Se o banco falhar; a tela de erro assume.
 */
export async function excluirMissao(id: string): Promise<never> {
  const supabase = await clienteComSessao();
  if (ehIdValido(id)) {
    try {
      await apagarMissao(supabase, id);
    } catch (erro) {
      if (erro instanceof ErroDeMissao) {
        registrarEvento('erro', 'supabase_falhou', {
          operacao: erro.operacao,
          codigo: erro.codigo ?? 'desconhecido',
        });
      }
      throw erro;
    }
  }
  revalidatePath(ROTA_INICIAL, 'layout');
  redirect(ROTA_PROJETOS);
}

const MOVIMENTO_INVALIDO: ResultadoMovimento = { ok: false, mensagem: 'Este projeto não existe mais.' };
const MOVIMENTO_FALHOU: ResultadoMovimento = {
  ok: false,
  mensagem: 'Não foi possível mover agora. Tente de novo em instantes.',
};

/**
 * Muda a fase do projeto (Quadro e detalhe). Repetir a fase atual não muda
 * nada; o banco deriva o status e grava a data da fase.
 *
 * @param id - Projeto (vem do cliente; validado aqui).
 * @param fase - Nova fase (só as 7 valem).
 * @returns `ok`, ou a mensagem para a tela.
 */
export async function moverMissao(id: string, fase: string): Promise<ResultadoMovimento> {
  const supabase = await clienteComSessao();
  if (!ehIdValido(id) || typeof fase !== 'string' || !ehFaseProjeto(fase)) return MOVIMENTO_INVALIDO;
  try {
    const situacao = await mudarFaseDaMissao(supabase, id, fase);
    if (situacao === 'inexistente') return MOVIMENTO_INVALIDO;
  } catch (erro) {
    if (!(erro instanceof ErroDeMissao)) throw erro;
    registrarFalhaDoMovimento(erro);
    return MOVIMENTO_FALHOU;
  }
  revalidatePath(ROTA_INICIAL, 'layout');
  return { ok: true };
}

const LIMITE_DE_FIXADOS: ResultadoMovimento = {
  ok: false,
  mensagem: 'Hoje já tem 5 itens fixados. Solte um para fixar este.',
};
const ITEM_INEXISTENTE: ResultadoMovimento = { ok: false, mensagem: 'Este item não existe mais.' };

/**
 * Fixa ou solta um projeto ou tarefa na tela Hoje (RF-34, RN-21).
 *
 * @param tipo - `projeto` ou `tarefa` (vem do cliente; validado aqui).
 * @param id - Item.
 * @param fixar - `true` para fixar, `false` para soltar.
 * @returns `ok`, a mensagem do limite de 5, ou a de item inexistente.
 */
export async function fixarItemEmHoje(tipo: string, id: string, fixar: boolean): Promise<ResultadoMovimento> {
  const supabase = await clienteComSessao();
  const tabela = tipo === 'projeto' ? 'projetos' : tipo === 'tarefa' ? 'atualizacoes' : null;
  if (tabela === null || !ehIdValido(id) || typeof fixar !== 'boolean') return ITEM_INEXISTENTE;
  try {
    const situacao = await fixarEmHoje(supabase, tabela, id, fixar);
    if (situacao === 'inexistente') return ITEM_INEXISTENTE;
  } catch (erro) {
    if (!(erro instanceof ErroDeMissao)) throw erro;
    if (erro.codigo === CODIGO_LIMITE_FIXADOS) return LIMITE_DE_FIXADOS;
    registrarFalhaDoMovimento(erro);
    return MOVIMENTO_FALHOU;
  }
  revalidatePath(ROTA_INICIAL, 'layout');
  return { ok: true };
}

/** SQLSTATE do trigger conferir_limite_fixados (migration painel_v2_gestao). */
const CODIGO_LIMITE_FIXADOS = 'GF001';

function registrarFalhaDoMovimento(erro: ErroDeMissao): void {
  registrarEvento('erro', 'supabase_falhou', {
    operacao: erro.operacao,
    codigo: erro.codigo ?? 'desconhecido',
  });
}
