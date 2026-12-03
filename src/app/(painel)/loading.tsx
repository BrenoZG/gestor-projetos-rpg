/**
 * Estado de carregamento das telas do Painel (a navegação já aparece; o
 * conteúdo carrega). `role="status"` anuncia a espera ao leitor de tela sem
 * roubar o foco; o esqueleto reserva o espaço para a tela não pular.
 */
export default function Carregando() {
  return (
    <div role="status" className="flex flex-1 flex-col gap-6 px-4 pt-6 pb-28 sm:px-6 lg:px-10 lg:py-10">
      <span className="sr-only">Carregando…</span>
      <div className="h-10 w-48 animate-pulse rounded-md bg-superficie motion-reduce:animate-none" />
      <div className="h-5 w-80 max-w-full animate-pulse rounded-md bg-superficie motion-reduce:animate-none" />
      <div className="mt-4 h-64 animate-pulse rounded-lg border border-borda bg-superficie/60 motion-reduce:animate-none" />
    </div>
  );
}
