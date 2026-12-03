'use client';

import { criarAtualizacao } from '@/acoes/atualizacoes';
import { AvisoErro } from '@/componentes/aviso-erro';
import { CLASSES_ROTULO } from '@/componentes/missoes/estilos';
import type { Atualizacao } from '@/dados/atualizacoes';
import type { ResumoMissao } from '@/dados/missoes';

import { FormularioAtualizacao } from './formulario-atualizacao';
import { ListaAtualizacoes } from './lista-atualizacoes';

/**
 * Seção "Tarefas" no fim do detalhe do projeto (RF-05 a RF-09): o formulário
 * de registro e a lista, da mais recente para a mais antiga pela criação.
 *
 * @param props - Projeto dono, tarefas, projetos para mover e se a lista falhou ao carregar.
 */
export function SecaoAtualizacoes({
  projetoId,
  atualizacoes,
  missoes,
  falhouAoCarregar,
}: {
  projetoId: string;
  atualizacoes: Atualizacao[];
  missoes: readonly ResumoMissao[];
  falhouAoCarregar: boolean;
}) {
  return (
    <section aria-labelledby="titulo-atualizacoes" className="flex flex-col gap-5 border-t border-borda pt-6">
      <h3 id="titulo-atualizacoes" className={CLASSES_ROTULO}>
        Tarefas · {atualizacoes.length}
      </h3>

      <div className="rounded-md border border-borda bg-fundo/40 p-4">
        <FormularioAtualizacao
          rotulo="Nova tarefa"
          acao={criarAtualizacao}
          inicial={{ titulo: '', descricao: '', prioridade: 'media', prazo: '', projetoId }}
          rotuloEnviar="Adicionar tarefa"
        />
      </div>

      {falhouAoCarregar ? (
        <AvisoErro titulo="Tarefas indisponíveis.">
          Não foi possível carregar as tarefas. Recarregue a página em instantes.
        </AvisoErro>
      ) : atualizacoes.length === 0 ? (
        <p className="rounded-md border border-dashed border-borda-campo px-6 py-8 text-center text-sm text-texto-suave">
          Nenhuma tarefa neste projeto ainda. Adicione a primeira acima.
        </p>
      ) : (
        <ListaAtualizacoes atualizacoes={atualizacoes} missoes={missoes} rotulo="Tarefas do projeto" />
      )}
    </section>
  );
}
