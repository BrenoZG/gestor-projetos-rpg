import 'server-only';
import { connection } from 'next/server';

import { listarAtualizacoesAbertas, type Atualizacao } from '@/dados/atualizacoes';
import { ErroDeMissao, listarMissoes, type Missao } from '@/dados/missoes';
import { montarHoje, type ItemDeHoje, type ListasDeHoje } from '@/dominio/hoje/hoje';
import { FASES_TERMINADAS } from '@/dominio/missoes/campos';
import { registrarEvento } from '@/lib/log';
import { criarClienteServidor } from '@/lib/supabase/servidor';

function itemDoProjeto(missao: Missao): ItemDeHoje {
  return {
    id: missao.id,
    tipo: 'projeto',
    titulo: missao.nome,
    projetoId: missao.id,
    projetoNome: missao.nome,
    prioridade: missao.prioridade,
    prazo: missao.prazo,
    fixado: missao.fixadoHoje,
    concluido: FASES_TERMINADAS.has(missao.fase),
    fase: missao.fase,
    atualizadoEm: missao.atualizadoEm,
  };
}

function itemDaTarefa(tarefa: Atualizacao): ItemDeHoje {
  return {
    id: tarefa.id,
    tipo: 'tarefa',
    titulo: tarefa.titulo,
    projetoId: tarefa.projetoId,
    projetoNome: tarefa.nomeMissao,
    prioridade: tarefa.prioridade,
    prazo: tarefa.prazo,
    fixado: tarefa.fixadoHoje,
    concluido: tarefa.status === 'concluido',
    fase: null,
    atualizadoEm: tarefa.atualizadoEm,
  };
}

/**
 * Lê projetos e tarefas abertas em paralelo e monta as listas de Hoje (D5).
 *
 * @returns As listas, ou `null` se o banco falhar (o código vai para o log).
 */
export async function carregarHoje(): Promise<ListasDeHoje | null> {
  await connection();
  const supabase = await criarClienteServidor();
  try {
    const [missoes, tarefas] = await Promise.all([
      listarMissoes(supabase),
      listarAtualizacoesAbertas(supabase),
    ]);
    return montarHoje([...missoes.map(itemDoProjeto), ...tarefas.map(itemDaTarefa)], new Date());
  } catch (erro) {
    if (!(erro instanceof ErroDeMissao)) throw erro;
    registrarEvento('erro', 'supabase_falhou', {
      operacao: erro.operacao,
      codigo: erro.codigo ?? 'desconhecido',
    });
    return null;
  }
}
