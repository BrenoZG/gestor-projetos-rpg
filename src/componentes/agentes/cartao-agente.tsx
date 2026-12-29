import type { MembroDaEquipe } from '@/dominio/agentes/equipe';
import { formatarDataHora } from '@/lib/datas';

import { FilhoteAgente } from './filhote-agente';

/**
 * Um agente da equipe: o boneco, o que ele busca, o que faz e com qual modelo
 * e esforço roda (RF-39, RF-41).
 *
 * @param props - O membro da equipe.
 */
export function CartaoAgente({ membro }: { membro: MembroDaEquipe }) {
  const { sincronia } = membro;
  return (
    <li className="group flex gap-4 rounded-lg border border-borda bg-superficie p-4 sm:p-5">
      <FilhoteAgente
        filhote={membro.filhote}
        className="h-24 w-22 shrink-0 rounded-md px-1.5 pt-2 sm:h-32 sm:w-29"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h2 className="font-display text-lg leading-tight font-bold break-words">{membro.titulo}</h2>
          {membro.situacao === 'em-estudo' ? (
            <span className="rounded-full border border-dashed border-borda-campo px-2.5 py-0.5 text-xs text-texto-suave">
              Em estudo
            </span>
          ) : null}
        </div>
        {membro.objetivo ? <p className="font-medium">{membro.objetivo}</p> : null}
        <p className="text-sm break-words text-texto-suave">{membro.oQueFaz}</p>
        {sincronia ? (
          <>
            <dl className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
              <div className="flex gap-2">
                <dt className="text-texto-suave">Modelo</dt>
                <dd className="font-mono">{sincronia.modelo ?? '—'}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="text-texto-suave">Esforço</dt>
                <dd className="font-mono">{sincronia.esforco ?? '—'}</dd>
              </div>
            </dl>
            <p className="text-xs text-texto-suave">
              Sincronizado em {formatarDataHora(sincronia.sincronizadoEm)}
            </p>
          </>
        ) : null}
      </div>
    </li>
  );
}
