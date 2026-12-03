import { ROTULOS_PRIORIDADE, type Prioridade } from '@/dominio/missoes/campos';
import { formatarData } from '@/lib/datas';

import { CLASSES_CHIP } from './estilos';

/** Alta ganha borda de atenção; a cor nunca é o único sinal (o texto diz a prioridade). */
const CLASSES_POR_PRIORIDADE: Readonly<Record<Prioridade, string>> = {
  alta: 'border-atencao text-texto',
  media: '',
  baixa: 'text-texto-tenue',
};

/**
 * Etiqueta da prioridade de um projeto ou tarefa (D5).
 *
 * @param props - A prioridade.
 */
export function EtiquetaPrioridade({ prioridade }: { prioridade: Prioridade }) {
  return (
    <span className={`${CLASSES_CHIP} ${CLASSES_POR_PRIORIDADE[prioridade]}`}>
      <span className="sr-only">Prioridade </span>
      {ROTULOS_PRIORIDADE[prioridade]}
    </span>
  );
}

/**
 * Etiqueta do prazo, quando houver (D5).
 *
 * @param props - Data `AAAA-MM-DD`, ou `null` (não mostra nada).
 */
export function EtiquetaPrazo({ prazo }: { prazo: string | null }) {
  if (prazo === null) return null;
  return <span className={CLASSES_CHIP}>Prazo {formatarData(prazo)}</span>;
}
