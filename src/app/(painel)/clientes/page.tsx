import type { Metadata } from 'next';
import Link from 'next/link';
import { connection } from 'next/server';
import { Suspense } from 'react';

import { AvisoErro } from '@/componentes/aviso-erro';
import { CabecalhoPagina, CLASSES_PAGINA } from '@/componentes/cabecalho-pagina';
import { CarregandoMissao } from '@/componentes/missoes/carregando-missao';
import { CLASSES_ACAO_PRINCIPAL } from '@/componentes/tela-sistema';
import { ErroDeCliente, listarClientes, type Cliente } from '@/dados/clientes';
import { ROTA_CLIENTES } from '@/dominio/acesso/rotas';
import { mascararContato } from '@/dominio/clientes/campos';
import { registrarEvento } from '@/lib/log';
import { criarClienteServidor } from '@/lib/supabase/servidor';

export const metadata: Metadata = { title: 'Clientes' };

async function consultar(): Promise<Cliente[] | null> {
  await connection();
  const supabase = await criarClienteServidor();
  try {
    return await listarClientes(supabase);
  } catch (erro) {
    if (!(erro instanceof ErroDeCliente)) throw erro;
    registrarEvento('erro', 'supabase_falhou', {
      operacao: erro.operacao,
      codigo: erro.codigo ?? 'desconhecido',
    });
    return null;
  }
}

const plural = (quantidade: number) => `${quantidade} ${quantidade === 1 ? 'projeto' : 'projetos'}`;

async function ConteudoClientes() {
  const clientes = await consultar();
  if (clientes === null) {
    return (
      <AvisoErro titulo="Clientes indisponíveis.">
        Não foi possível carregar os clientes. Recarregue a página em instantes.
      </AvisoErro>
    );
  }
  if (clientes.length === 0) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-lg border border-dashed border-borda-campo px-6 py-10">
        <p className="text-texto">Nenhum cliente ainda.</p>
        <p className="max-w-xl text-sm text-texto-suave">
          Cadastre quem encomenda trabalho a você e ligue cada projeto ao cliente dele.
        </p>
        <Link href={`${ROTA_CLIENTES}/novo`} className={CLASSES_ACAO_PRINCIPAL}>
          Cadastrar o primeiro cliente
        </Link>
      </div>
    );
  }
  return (
    <ul aria-label="Clientes" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {clientes.map((cliente) => {
        const contato = mascararContato(cliente.contato);
        return (
          <li key={cliente.id}>
            <Link
              href={`${ROTA_CLIENTES}/${cliente.id}`}
              className="flex h-full flex-col gap-1.5 rounded-lg border border-borda bg-superficie p-4 transition-colors duration-200 hover:border-borda-forte focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento"
            >
              <span className="font-display text-base font-bold break-words">{cliente.nome}</span>
              {cliente.empresa && (
                <span className="text-sm break-words text-texto-suave">{cliente.empresa}</span>
              )}
              <span className="mt-auto flex flex-wrap gap-x-3 gap-y-1 pt-2 text-sm text-texto-suave">
                <span>{plural(cliente.quantidadeProjetos)}</span>
                {contato && (
                  <span>
                    <span className="sr-only">Contato mascarado: </span>
                    {contato}
                  </span>
                )}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Lista de Clientes (D6): nome, empresa, quantos projetos e o contato
 * mascarado (dado pessoal; inteiro só no detalhe).
 *
 * @returns A página.
 */
export default function PaginaClientes() {
  return (
    <div className={CLASSES_PAGINA}>
      <CabecalhoPagina
        titulo="Clientes"
        descricao="Para quem você trabalha e quais projetos são de cada um."
        acao={
          <Link href={`${ROTA_CLIENTES}/novo`} className={`${CLASSES_ACAO_PRINCIPAL} gap-2`}>
            <span aria-hidden="true">+</span> Novo cliente
          </Link>
        }
      />
      <Suspense fallback={<CarregandoMissao />}>
        <ConteudoClientes />
      </Suspense>
    </div>
  );
}
