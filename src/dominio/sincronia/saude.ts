/**
 * Saúde da sincronia (RF-38): há quanto tempo o PC enviou pela última vez e se
 * isso já pede atenção. Regras puras: a hora atual entra como parâmetro.
 */

/** Acima disso a Hoje avisa que a sincronia parou (pré-mortem 1 da proposta). */
export const LIMITE_SINCRONIA_HORAS = 24;

const MS_POR_MINUTO = 60_000;
const MINUTOS_POR_HORA = 60;
const HORAS_POR_DIA = 24;

export type SaudeDaSincronia =
  { tipo: 'nunca' } | { tipo: 'em-dia'; decorrido: string } | { tipo: 'atrasada'; decorrido: string };

/**
 * Tempo decorrido em português curto.
 *
 * @param ms - Milissegundos desde o evento (negativo conta como zero).
 * @returns "agora", "há 12 min", "há 3 h" ou "há 2 dias".
 */
export function descreverDecorrido(ms: number): string {
  const minutos = Math.floor(Math.max(ms, 0) / MS_POR_MINUTO);
  if (minutos < 1) return 'agora';
  if (minutos < MINUTOS_POR_HORA) return `há ${minutos} min`;
  const horas = Math.floor(minutos / MINUTOS_POR_HORA);
  if (horas < HORAS_POR_DIA) return `há ${horas} h`;
  const dias = Math.floor(horas / HORAS_POR_DIA);
  return dias === 1 ? 'há 1 dia' : `há ${dias} dias`;
}

/**
 * Classifica a última sincronia.
 *
 * @param ultima - Hora ISO do último envio aceito, ou `null` se nunca houve.
 * @param agora - Hora de referência.
 * @returns `nunca`, `em-dia` (até 24 h) ou `atrasada` (mais de 24 h).
 */
export function avaliarSincronia(ultima: string | null, agora: Date): SaudeDaSincronia {
  if (ultima === null) return { tipo: 'nunca' };
  const ms = agora.getTime() - new Date(ultima).getTime();
  const decorrido = descreverDecorrido(ms);
  const limiteMs = LIMITE_SINCRONIA_HORAS * MINUTOS_POR_HORA * MS_POR_MINUTO;
  return ms > limiteMs ? { tipo: 'atrasada', decorrido } : { tipo: 'em-dia', decorrido };
}
