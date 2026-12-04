/**
 * Esqueleto de um bloco que ainda está carregando: reserva o espaço (sem salto
 * de layout) e anuncia a espera sem roubar o foco.
 *
 * @param props - Nome acessível da espera e quantas linhas reservar.
 */
export function CarregandoBloco({ rotulo, linhas = 2 }: { rotulo: string; linhas?: number }) {
  return (
    <div role="status" aria-label={rotulo} className="flex flex-col gap-3">
      {Array.from({ length: linhas }, (_, linha) => (
        <div
          key={linha}
          className="h-10 animate-pulse rounded-md bg-superficie-alta motion-reduce:animate-none"
        />
      ))}
    </div>
  );
}
