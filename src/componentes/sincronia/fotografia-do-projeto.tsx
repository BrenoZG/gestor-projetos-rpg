import 'server-only';

import { AvisoErro } from '@/componentes/aviso-erro';
import { CLASSES_ROTULO } from '@/componentes/missoes/estilos';
import {
  ErroDeSincronia,
  lerFotografiaDoProjeto,
  type FotografiaDoProjeto,
  type RegistroDoProjeto,
} from '@/dados/sincronia';
import { formatarData, formatarDataHora } from '@/lib/datas';
import { registrarEvento } from '@/lib/log';
import { criarClienteServidor } from '@/lib/supabase/servidor';

const ROTULO_DO_REGISTRO: Record<RegistroDoProjeto['tipo'], string> = {
  decisao: 'Decisão',
  historico: 'Histórico',
};

function ListaDoMapa({ id, titulo, itens }: { id: string; titulo: string; itens: readonly string[] }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-2">
      <h4 id={id} className={CLASSES_ROTULO}>
        {titulo}
      </h4>
      {itens.length === 0 ? (
        <p className="text-sm text-texto-suave">Nada anotado.</p>
      ) : (
        <ul className="flex list-disc flex-col gap-1 pl-5 text-sm break-words">
          {itens.map((item, posicao) => (
            <li key={posicao}>{item}</li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Repositorio({ fotografia }: { fotografia: FotografiaDoProjeto }) {
  return (
    <dl className="grid gap-3 text-sm sm:grid-cols-3">
      <div>
        <dt className={CLASSES_ROTULO}>Branch</dt>
        <dd className="font-mono break-all">{fotografia.branch ?? '—'}</dd>
      </div>
      <div>
        <dt className={CLASSES_ROTULO}>Último CI</dt>
        <dd>{fotografia.ci ?? '—'}</dd>
      </div>
      <div>
        <dt className={CLASSES_ROTULO}>PRs abertos</dt>
        <dd>
          {fotografia.prs.length === 0 ? (
            'Nenhum'
          ) : (
            <ul className="flex flex-col gap-1">
              {fotografia.prs.map((pr) => (
                <li key={pr.numero} className="break-words">
                  #{pr.numero} {pr.titulo}
                </li>
              ))}
            </ul>
          )}
        </dd>
      </div>
    </dl>
  );
}

/**
 * Bloco "No PC" do detalhe do projeto (RF-36, RF-40): o `Mapa/` da pasta
 * ligada, o repositório e as linhas recentes de decisões e histórico.
 * Projeto sem pasta sincronizada não mostra nada.
 *
 * @param props - Id do projeto.
 */
export async function FotografiaDoProjetoNoPc({ projetoId }: { projetoId: string }) {
  let dados: Awaited<ReturnType<typeof lerFotografiaDoProjeto>>;
  try {
    dados = await lerFotografiaDoProjeto(await criarClienteServidor(), projetoId);
  } catch (erro) {
    if (!(erro instanceof ErroDeSincronia)) throw erro;
    registrarEvento('erro', 'supabase_falhou', {
      operacao: erro.operacao,
      codigo: erro.codigo ?? 'desconhecido',
    });
    return <AvisoErro titulo="Dados do PC indisponíveis.">Recarregue a página em instantes.</AvisoErro>;
  }
  if (!dados) return null;
  const { fotografia, registros } = dados;

  return (
    <section aria-labelledby="titulo-no-pc" className="flex flex-col gap-5 border-t border-borda pt-6">
      <div className="flex flex-col gap-1">
        <h3 id="titulo-no-pc" className="font-display text-lg font-bold">
          No PC
        </h3>
        <p className="text-sm text-texto-suave">
          Pasta <span className="font-mono break-all">{fotografia.pasta}</span> · mapa de{' '}
          {formatarData(fotografia.mapaAtualizado)} · sincronizado em{' '}
          {formatarDataHora(fotografia.sincronizadoEm)}
        </p>
      </div>
      <ListaDoMapa id="titulo-pc-agora" titulo="Agora" itens={fotografia.agora} />
      <ListaDoMapa id="titulo-pc-proximos" titulo="Próximos passos" itens={fotografia.proximos} />
      <ListaDoMapa id="titulo-pc-pendencias" titulo="Pendências do dono" itens={fotografia.pendencias} />
      <Repositorio fotografia={fotografia} />

      <section aria-labelledby="titulo-pc-registros" className="flex flex-col gap-2">
        <h4 id="titulo-pc-registros" className={CLASSES_ROTULO}>
          Decisões e histórico recentes
        </h4>
        {registros.length === 0 ? (
          <p className="text-sm text-texto-suave">Nenhuma linha recebida ainda.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {registros.map((registro, posicao) => (
              <li
                key={posicao}
                className="rounded-md border border-borda bg-fundo px-3 py-2 text-sm break-words"
              >
                <span className="text-texto-suave">
                  {ROTULO_DO_REGISTRO[registro.tipo]} · {formatarData(registro.data)}
                </span>
                <p className="mt-1">{registro.texto}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  );
}
