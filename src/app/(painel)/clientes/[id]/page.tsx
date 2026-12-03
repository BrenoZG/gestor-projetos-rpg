import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { Suspense } from 'react';

import { editarCliente, excluirCliente } from '@/acoes/clientes';
import { AvisoErro } from '@/componentes/aviso-erro';
import { FormularioCliente } from '@/componentes/clientes/formulario-cliente';
import { CarregandoMissao } from '@/componentes/missoes/carregando-missao';
import { ConfirmarExclusao } from '@/componentes/missoes/confirmar-exclusao';
import { CLASSES_ROTULO } from '@/componentes/missoes/estilos';
import { JanelaMissao } from '@/componentes/missoes/janela-missao';
import {
  ErroDeCliente,
  listarProjetosDoCliente,
  obterCliente,
  type Cliente,
  type ProjetoDoCliente,
} from '@/dados/clientes';
import { ROTA_CLIENTES } from '@/dominio/acesso/rotas';
import { ehFaseProjeto, ROTULOS_FASE } from '@/dominio/missoes/campos';
import { registrarEvento } from '@/lib/log';
import { criarClienteServidor } from '@/lib/supabase/servidor';
import { ehUuid } from '@/lib/uuid';

export const metadata: Metadata = { title: 'Cliente' };

/**
 * Lê o cliente da URL e os projetos dele. Id malformado, inexistente ou de
 * outro usuário (o RLS esconde) → 404.
 */
async function carregar(
  params: Promise<{ id: string }>,
): Promise<{ cliente: Cliente; projetos: ProjetoDoCliente[] | null }> {
  const { id } = await params;
  if (!ehUuid(id)) notFound();
  await connection();
  const supabase = await criarClienteServidor();
  let cliente: Cliente | null;
  try {
    cliente = await obterCliente(supabase, id);
  } catch (erro) {
    if (!(erro instanceof ErroDeCliente)) throw erro;
    registrarEvento('erro', 'supabase_falhou', {
      operacao: erro.operacao,
      codigo: erro.codigo ?? 'desconhecido',
    });
    throw new Error('Não foi possível carregar o cliente.');
  }
  if (!cliente) notFound();

  // Sem a lista de projetos, o cadastro continua editável: registra e segue.
  let projetos: ProjetoDoCliente[] | null;
  try {
    projetos = await listarProjetosDoCliente(supabase, id);
  } catch (erro) {
    if (!(erro instanceof ErroDeCliente)) throw erro;
    registrarEvento('erro', 'supabase_falhou', {
      operacao: erro.operacao,
      codigo: erro.codigo ?? 'desconhecido',
    });
    projetos = null;
  }
  return { cliente, projetos };
}

function ProjetosDoCliente({ projetos }: { projetos: ProjetoDoCliente[] | null }) {
  if (projetos === null) {
    return (
      <AvisoErro titulo="Projetos indisponíveis.">
        Não foi possível carregar os projetos deste cliente. Recarregue a página em instantes.
      </AvisoErro>
    );
  }
  if (projetos.length === 0) {
    return (
      <p className="text-sm text-texto-suave">
        Nenhum projeto ligado. Escolha o cliente ao criar ou editar um projeto.
      </p>
    );
  }
  return (
    <ul className="flex flex-col gap-2">
      {projetos.map((projeto) => (
        <li key={projeto.id} className="flex flex-wrap items-center justify-between gap-2">
          <Link
            href={`/missoes/${projeto.id}`}
            className="break-words text-texto underline underline-offset-4 hover:text-acento-titulo focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento"
          >
            {projeto.nome}
          </Link>
          <span className="text-sm text-texto-suave">
            {ehFaseProjeto(projeto.fase) ? ROTULOS_FASE[projeto.fase] : projeto.fase}
          </span>
        </li>
      ))}
    </ul>
  );
}

async function DetalheCliente({ params }: { params: Promise<{ id: string }> }) {
  const { cliente, projetos } = await carregar(params);
  const quantidade = cliente.quantidadeProjetos;
  return (
    <div className="flex flex-col gap-8">
      <FormularioCliente
        acao={editarCliente.bind(null, cliente.id)}
        inicial={{
          nome: cliente.nome,
          empresa: cliente.empresa ?? '',
          contato: cliente.contato ?? '',
          observacoes: cliente.observacoes ?? '',
        }}
        rotuloEnviar="Salvar alterações"
        rotuloEnviando="Salvando…"
        hrefCancelar={ROTA_CLIENTES}
      />

      <section
        aria-labelledby="titulo-projetos-cliente"
        className="flex flex-col gap-3 border-t border-borda pt-6"
      >
        <h2 id="titulo-projetos-cliente" className={CLASSES_ROTULO}>
          Projetos · {quantidade}
        </h2>
        <ProjetosDoCliente projetos={projetos} />
      </section>

      <div className="border-t border-borda pt-6">
        <ConfirmarExclusao
          pergunta={`Excluir o cliente “${cliente.nome}”?`}
          detalhe={
            quantidade === 0
              ? 'O cadastro será apagado. Esta ação não pode ser desfeita.'
              : `O cadastro será apagado e ${quantidade === 1 ? 'o projeto ligado fica' : `os ${quantidade} projetos ligados ficam`} sem cliente. Esta ação não pode ser desfeita.`
          }
          rotuloConfirmar="Excluir cliente"
          acao={excluirCliente.bind(null, cliente.id)}
        />
      </div>
    </div>
  );
}

/**
 * Detalhe e edição de um cliente (D6): o cadastro completo (o contato inteiro
 * só aparece aqui), os projetos ligados e a exclusão.
 *
 * @param props - `params.id` do cliente.
 * @returns A página.
 */
export default function PaginaCliente({ params }: PageProps<'/clientes/[id]'>) {
  return (
    <JanelaMissao titulo="Cliente" voltarPara={ROTA_CLIENTES} textoVoltar="Clientes">
      <Suspense fallback={<CarregandoMissao />}>
        <DetalheCliente params={params} />
      </Suspense>
    </JanelaMissao>
  );
}
