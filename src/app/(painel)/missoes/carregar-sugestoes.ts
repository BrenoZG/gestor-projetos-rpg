import 'server-only';

import { connection } from 'next/server';

import { ErroDeCliente, listarResumoDosClientes, type ResumoCliente } from '@/dados/clientes';
import { ErroDeMissao, listarNomesDeStacks, listarNomesDeTags } from '@/dados/missoes';
import { registrarEvento } from '@/lib/log';
import { criarClienteServidor } from '@/lib/supabase/servidor';

export type Sugestoes = { stacks: string[]; tags: string[]; clientes: ResumoCliente[] };

async function semFalhar<T>(consulta: Promise<T[]>): Promise<T[]> {
  try {
    return await consulta;
  } catch (erro) {
    // Sem o autocompletar, o formulário continua possível: registra e segue.
    if (!(erro instanceof ErroDeMissao || erro instanceof ErroDeCliente)) throw erro;
    registrarEvento('erro', 'supabase_falhou', {
      operacao: erro.operacao,
      codigo: erro.codigo ?? 'desconhecido',
    });
    return [];
  }
}

/**
 * Stacks (e ferramentas), tags e clientes já cadastrados, para o
 * autocompletar e o seletor do formulário de projeto. As consultas correm em
 * paralelo.
 *
 * @returns As listas de nomes; a que falhar vem vazia.
 */
export async function carregarSugestoes(): Promise<Sugestoes> {
  // Só na requisição real (ver docs/arquitetura.md §7): o supabase-js usa Date.now().
  await connection();
  const supabase = await criarClienteServidor();
  const [stacks, tags, clientes] = await Promise.all([
    semFalhar(listarNomesDeStacks(supabase)),
    semFalhar(listarNomesDeTags(supabase)),
    semFalhar(listarResumoDosClientes(supabase)),
  ]);
  return { stacks, tags, clientes };
}
