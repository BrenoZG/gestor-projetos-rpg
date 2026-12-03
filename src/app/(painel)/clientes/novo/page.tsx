import type { Metadata } from 'next';

import { criarCliente } from '@/acoes/clientes';
import { FormularioCliente, VALORES_NOVO_CLIENTE } from '@/componentes/clientes/formulario-cliente';
import { JanelaMissao } from '@/componentes/missoes/janela-missao';
import { ROTA_CLIENTES } from '@/dominio/acesso/rotas';

export const metadata: Metadata = { title: 'Novo cliente' };

/**
 * Cadastro de Cliente (D6).
 *
 * @returns Página com o formulário vazio.
 */
export default function PaginaNovoCliente() {
  return (
    <JanelaMissao titulo="Novo cliente" voltarPara={ROTA_CLIENTES} textoVoltar="Clientes">
      <FormularioCliente
        acao={criarCliente}
        inicial={VALORES_NOVO_CLIENTE}
        rotuloEnviar="Cadastrar cliente"
        rotuloEnviando="Cadastrando…"
        hrefCancelar={ROTA_CLIENTES}
      />
    </JanelaMissao>
  );
}
