'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

import { clienteComSessao, ehIdValido } from '@/acoes/checagens';
import type { EstadoFormularioCliente } from '@/acoes/clientes-estado';
import { mensagemDoErroDoCliente, validarFormularioCliente } from '@/acoes/clientes-validacao';
import { apagarCliente, ErroDeCliente, salvarCliente } from '@/dados/clientes';
import { ROTA_CLIENTES, ROTA_INICIAL } from '@/dominio/acesso/rotas';
import { registrarEvento } from '@/lib/log';

/**
 * Server Actions dos Clientes (D6). Cada uma é alcançável por um POST direto,
 * então todas conferem a sessão e validam a entrada antes do banco; o RLS
 * garante que só os clientes do próprio usuário sejam alterados. Nenhum log
 * leva nome ou contato: só a operação e o SQLSTATE.
 */

/** SQLSTATEs que são erro de uso (a tela explica), não falha a investigar. */
const ERROS_ESPERADOS = new Set(['23505', 'P0002']);

const CLIENTE_INEXISTENTE: EstadoFormularioCliente = { erros: {}, mensagem: 'Este cliente não existe mais.' };

function lerFormulario(formulario: FormData): Record<string, unknown> {
  return {
    nome: formulario.get('nome'),
    empresa: formulario.get('empresa'),
    contato: formulario.get('contato'),
    observacoes: formulario.get('observacoes'),
  };
}

async function gravar(id: string | null, formulario: FormData): Promise<EstadoFormularioCliente> {
  const supabase = await clienteComSessao();
  const validacao = validarFormularioCliente(lerFormulario(formulario));
  if (!validacao.ok) return { erros: validacao.erros, mensagem: null };

  const resultado = await salvarCliente(supabase, id, validacao.dados);
  if (!resultado.ok) {
    if (!ERROS_ESPERADOS.has(resultado.codigo ?? '')) {
      registrarEvento('erro', 'supabase_falhou', {
        operacao: 'salvar_cliente',
        codigo: resultado.codigo ?? 'desconhecido',
      });
    }
    const { campo, mensagem } = mensagemDoErroDoCliente(resultado.codigo);
    return campo ? { erros: { [campo]: mensagem }, mensagem: null } : { erros: {}, mensagem };
  }

  revalidatePath(ROTA_INICIAL, 'layout');
  redirect(`${ROTA_CLIENTES}/${resultado.id}`);
}

/**
 * Cadastra um cliente e abre o detalhe dele.
 *
 * @param _estadoAnterior - Estado do envio anterior (exigido pelo `useActionState`).
 * @param formulario - Campos do formulário de Cliente.
 * @returns Erros a exibir; em caso de sucesso, redireciona e não retorna.
 */
export async function criarCliente(
  _estadoAnterior: EstadoFormularioCliente,
  formulario: FormData,
): Promise<EstadoFormularioCliente> {
  return gravar(null, formulario);
}

/**
 * Edita um cliente.
 *
 * @param id - Cliente a editar (ligado com `.bind`; validado aqui, pois vem do cliente).
 * @param _estadoAnterior - Estado do envio anterior.
 * @param formulario - Campos do formulário de Cliente.
 * @returns Erros a exibir; em caso de sucesso, redireciona e não retorna.
 */
export async function editarCliente(
  id: string,
  _estadoAnterior: EstadoFormularioCliente,
  formulario: FormData,
): Promise<EstadoFormularioCliente> {
  if (!ehIdValido(id)) return CLIENTE_INEXISTENTE;
  return gravar(id, formulario);
}

/**
 * Exclui um cliente e volta à lista. Os projetos dele ficam sem cliente.
 * Excluir o que já não existe também volta à lista: o resultado é o mesmo.
 *
 * @param id - Cliente a excluir (ligado com `.bind`; validado aqui).
 * @throws {ErroDeCliente} Se o banco falhar; a tela de erro assume.
 */
export async function excluirCliente(id: string): Promise<never> {
  const supabase = await clienteComSessao();
  if (ehIdValido(id)) {
    try {
      await apagarCliente(supabase, id);
    } catch (erro) {
      if (erro instanceof ErroDeCliente) {
        registrarEvento('erro', 'supabase_falhou', {
          operacao: erro.operacao,
          codigo: erro.codigo ?? 'desconhecido',
        });
      }
      throw erro;
    }
  }
  revalidatePath(ROTA_INICIAL, 'layout');
  redirect(ROTA_CLIENTES);
}
