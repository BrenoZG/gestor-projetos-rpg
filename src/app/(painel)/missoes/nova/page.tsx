import type { Metadata } from 'next';
import { Suspense } from 'react';

import { criarMissao } from '@/acoes/missoes';
import { CarregandoMissao } from '@/componentes/missoes/carregando-missao';
import { FormularioMissao, VALORES_NOVA_MISSAO } from '@/componentes/missoes/formulario-missao';
import { JanelaMissao } from '@/componentes/missoes/janela-missao';
import { ROTA_PROJETOS } from '@/dominio/acesso/rotas';

import { carregarSugestoes } from '../carregar-sugestoes';

export const metadata: Metadata = { title: 'Novo projeto' };

async function FormularioNovaMissao() {
  const sugestoes = await carregarSugestoes();
  return (
    <FormularioMissao
      acao={criarMissao}
      modo="criar"
      inicial={VALORES_NOVA_MISSAO}
      sugestoesStacks={sugestoes.stacks}
      sugestoesTags={sugestoes.tags}
      clientes={sugestoes.clientes}
      rotuloEnviar="Criar projeto"
      rotuloEnviando="Criando…"
      hrefCancelar={ROTA_PROJETOS}
    />
  );
}

/**
 * Cadastro de projeto (RF-01, RF-23), com fase inicial, cliente, prioridade
 * e prazo.
 *
 * @returns Página com o formulário de novo projeto.
 */
export default function PaginaNovaMissao() {
  return (
    <JanelaMissao titulo="Novo projeto" voltarPara={ROTA_PROJETOS} textoVoltar="Projetos">
      <Suspense fallback={<CarregandoMissao />}>
        <FormularioNovaMissao />
      </Suspense>
    </JanelaMissao>
  );
}
