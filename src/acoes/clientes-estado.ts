/**
 * Formato do estado do formulário de Cliente, compartilhado entre as Server
 * Actions e o componente de cliente. Fica separado da validação para que o
 * Zod não entre no bundle do navegador (ele usa `Function`, barrado pela CSP).
 */

export type CampoCliente = 'nome' | 'empresa' | 'contato' | 'observacoes';

export type ErrosCliente = Partial<Record<CampoCliente, string>>;

/** Estado entre envios (`useActionState`): erros por campo e aviso geral. */
export type EstadoFormularioCliente = { erros: ErrosCliente; mensagem: string | null };

export const ESTADO_INICIAL_CLIENTE: EstadoFormularioCliente = { erros: {}, mensagem: null };
