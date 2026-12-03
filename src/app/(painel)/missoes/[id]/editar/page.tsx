import type { Metadata } from 'next';
import { Suspense } from 'react';

import { editarMissao } from '@/acoes/missoes';
import { CarregandoMissao } from '@/componentes/missoes/carregando-missao';
import {
  FormularioMissao,
  VALORES_NOVA_MISSAO,
  type ValoresMissao,
} from '@/componentes/missoes/formulario-missao';
import { JanelaMissao } from '@/componentes/missoes/janela-missao';
import type { Missao } from '@/dados/missoes';
import { ROTA_PROJETOS } from '@/dominio/acesso/rotas';

import { carregarSugestoes } from '../../carregar-sugestoes';
import { carregarMissaoDaUrl } from '../carregar-missao';

export const metadata: Metadata = { title: 'Editar projeto' };

/** Valores do formulário a partir do projeto gravado; sem parte técnica, ela começa vazia. */
function valoresDaMissao(missao: Missao): ValoresMissao {
  const tecnicos =
    missao.tipo === 'dev'
      ? {
          arquitetura: missao.arquitetura ?? VALORES_NOVA_MISSAO.arquitetura,
          estilo: missao.estilo ?? VALORES_NOVA_MISSAO.estilo,
          capacidades: missao.capacidades,
        }
      : {
          arquitetura: VALORES_NOVA_MISSAO.arquitetura,
          estilo: VALORES_NOVA_MISSAO.estilo,
          capacidades: VALORES_NOVA_MISSAO.capacidades,
        };
  return {
    tipo: missao.tipo,
    nome: missao.nome,
    descricao: missao.descricao,
    ...tecnicos,
    fase: missao.fase,
    prioridade: missao.prioridade,
    prazo: missao.prazo ?? '',
    clienteId: missao.clienteId ?? '',
    stacks: missao.stacks,
    tags: missao.tags,
    links: missao.links.map((link, indice) => ({
      chave: `gravado-${indice}`,
      url: link.url,
      titulo: link.titulo ?? '',
    })),
  };
}

async function FormularioEdicao({ params }: { params: Promise<{ id: string }> }) {
  const [missao, sugestoes] = await Promise.all([carregarMissaoDaUrl(params), carregarSugestoes()]);

  return (
    <FormularioMissao
      acao={editarMissao.bind(null, missao.id)}
      modo="editar"
      inicial={valoresDaMissao(missao)}
      sugestoesStacks={sugestoes.stacks}
      sugestoesTags={sugestoes.tags}
      clientes={sugestoes.clientes}
      rotuloEnviar="Salvar alterações"
      rotuloEnviando="Salvando…"
      hrefCancelar={`/missoes/${missao.id}`}
    />
  );
}

/**
 * Edição de projeto (RF-03), inclusive o tipo (RN-16). A fase muda pelo
 * detalhe e pelo Quadro, não por aqui.
 *
 * @param props - `params.id` do projeto.
 * @returns Página com o formulário preenchido.
 */
export default function PaginaEditarMissao({ params }: PageProps<'/missoes/[id]/editar'>) {
  return (
    <JanelaMissao titulo="Editar projeto" voltarPara={ROTA_PROJETOS} textoVoltar="Projetos">
      <Suspense fallback={<CarregandoMissao />}>
        <FormularioEdicao params={params} />
      </Suspense>
    </JanelaMissao>
  );
}
