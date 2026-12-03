'use client';

import { useOptimistic, useState, useTransition } from 'react';

import { fixarItemEmHoje } from '@/acoes/missoes';
import type { ResultadoMovimento } from '@/acoes/missoes-estado';
import { AvisoErro } from '@/componentes/aviso-erro';

const FALHA_DE_REDE: ResultadoMovimento = {
  ok: false,
  mensagem: 'Não foi possível mudar o foco de hoje agora. Confira a conexão e tente de novo.',
};

/**
 * Liga e desliga o item no foco de Hoje (D5). É um botão de alternância
 * (`aria-pressed`): o leitor de tela anuncia "pressionado" quando está fixado.
 * O texto não muda com o estado (padrão ARIA de toggle) e o nome acessível
 * começa pelo texto visível, para o comando de voz achar o botão (WCAG 2.5.3).
 * Ligado, o estado aparece também na estrela preenchida e no negrito, não só na cor.
 * O limite de 5 fixados vem do banco e volta como mensagem.
 *
 * @param props - Tipo e id do item, nome (para o rótulo) e se já está fixado.
 */
export function BotaoFixar({
  tipo,
  id,
  nome,
  fixado,
}: {
  tipo: 'projeto' | 'tarefa';
  id: string;
  nome: string;
  fixado: boolean;
}) {
  const [atual, aplicar] = useOptimistic(fixado, (_anterior, novo: boolean) => novo);
  const [pendente, iniciarTransicao] = useTransition();
  const [erro, setErro] = useState<string | null>(null);

  function alternar(): void {
    const novo = !atual;
    setErro(null);
    iniciarTransicao(async () => {
      aplicar(novo);
      let resultado: ResultadoMovimento;
      try {
        resultado = await fixarItemEmHoje(tipo, id, novo);
      } catch {
        resultado = FALHA_DE_REDE;
      }
      if (!resultado.ok) setErro(resultado.mensagem);
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={alternar}
        aria-pressed={atual}
        aria-label={`Fixar em Hoje: ${nome}`}
        disabled={pendente}
        className={`inline-flex min-h-11 w-fit cursor-pointer items-center gap-2 rounded-md border px-4 text-sm transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento disabled:cursor-wait ${
          atual
            ? 'border-acento bg-acento-suave font-semibold text-texto'
            : 'border-borda-forte text-texto-suave hover:text-texto'
        }`}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-4 w-4"
          fill={atual ? 'currentColor' : 'none'}
          stroke="currentColor"
          strokeWidth={1.75}
        >
          <path
            d="m12 3 2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7L12 3Z"
            strokeLinejoin="round"
          />
        </svg>
        Fixar em Hoje
      </button>
      {erro && <AvisoErro titulo="Foco de hoje não mudou.">{erro}</AvisoErro>}
    </div>
  );
}
