import 'server-only';
import { connection } from 'next/server';

import { listarAtualizacoesAbertas, type Atualizacao } from '@/dados/atualizacoes';
import { ErroDeMissao, listarMissoes, type Missao } from '@/dados/missoes';
import { ErroDeSincronia, lerDatasDoMapa } from '@/dados/sincronia';
import { montarHoje, ultimaMudanca, type ItemDeHoje, type ListasDeHoje } from '@/dominio/hoje/hoje';
import { FASES_TERMINADAS } from '@/dominio/missoes/campos';
import { registrarEvento } from '@/lib/log';
import { criarClienteServidor } from '@/lib/supabase/servidor';

type ClienteSupabase = Awaited<ReturnType<typeof criarClienteServidor>>;

function itemDoProjeto(missao: Missao, mapaAtualizado: string | undefined, agora: Date): ItemDeHoje {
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
    atualizadoEm: ultimaMudanca(missao.atualizadoEm, mapaAtualizado, agora),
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

function registrarFalha(erro: ErroDeMissao | ErroDeSincronia): void {
  registrarEvento('erro', 'supabase_falhou', {
    operacao: erro.operacao,
    codigo: erro.codigo ?? 'desconhecido',
  });
}

/** Datas do Mapa; se a leitura falhar, Hoje segue só com as edições do painel. */
async function datasDoMapaOuVazio(supabase: ClienteSupabase): Promise<Map<string, string>> {
  try {
    return await lerDatasDoMapa(supabase);
  } catch (erro) {
    if (!(erro instanceof ErroDeSincronia)) throw erro;
    registrarFalha(erro);
    return new Map();
  }
}

/**
 * Lê projetos, tarefas abertas e datas do Mapa em paralelo e monta as listas de Hoje (D5).
 *
 * @returns As listas, ou `null` se o banco falhar (o código vai para o log).
 */
export async function carregarHoje(): Promise<ListasDeHoje | null> {
  await connection();
  const supabase = await criarClienteServidor();
  try {
    const [missoes, tarefas, datasDoMapa] = await Promise.all([
      listarMissoes(supabase),
      listarAtualizacoesAbertas(supabase),
      datasDoMapaOuVazio(supabase),
    ]);
    const agora = new Date();
    const projetos = missoes.map((missao) => itemDoProjeto(missao, datasDoMapa.get(missao.id), agora));
    return montarHoje([...projetos, ...tarefas.map(itemDaTarefa)], agora);
  } catch (erro) {
    if (!(erro instanceof ErroDeMissao)) throw erro;
    registrarFalha(erro);
    return null;
  }
}
