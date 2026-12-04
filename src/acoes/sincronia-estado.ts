/**
 * Estado da seção Sincronia das Configurações, compartilhado entre as Server
 * Actions e o componente. A chave só existe no estado logo depois de gerada:
 * ela é mostrada uma vez e nunca volta do banco (ADR-0013).
 */
export type EstadoChaveSincronia =
  | { tipo: 'parado' }
  | { tipo: 'gerada'; chave: string }
  | { tipo: 'revogada' }
  | { tipo: 'erro'; mensagem: string };

export const ESTADO_INICIAL_CHAVE: EstadoChaveSincronia = { tipo: 'parado' };
