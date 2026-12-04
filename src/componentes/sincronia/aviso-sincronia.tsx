import 'server-only';

import Link from 'next/link';

import { ErroDeSincronia, lerEstadoDaChave } from '@/dados/sincronia';
import { ROTA_CONFIGURACOES } from '@/dominio/acesso/rotas';
import { avaliarSincronia, LIMITE_SINCRONIA_HORAS } from '@/dominio/sincronia/saude';
import { registrarEvento } from '@/lib/log';
import { criarClienteServidor } from '@/lib/supabase/servidor';

function IconeAtencao() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      width="20"
      height="20"
      className="mt-px shrink-0 text-atencao"
    >
      <path
        d="M10 2.5 18.5 17h-17L10 2.5Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M10 8v4" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
      <circle cx="10" cy="14.5" r="1" fill="currentColor" />
    </svg>
  );
}

/**
 * Topo da Hoje (RF-38): há quanto tempo o PC sincronizou. Passou de 24 h, vira
 * um aviso com ícone e texto (a cor nunca é o único sinal), anunciado em
 * `role="status"` sem roubar o foco.
 *
 * @param props - Hora de referência (a página lê o relógio só na requisição).
 */
export async function AvisoSincronia({ agora }: { agora: Date }) {
  let ultima: string | null;
  try {
    ultima = (await lerEstadoDaChave(await criarClienteServidor())).ultimaSincronia;
  } catch (erro) {
    if (!(erro instanceof ErroDeSincronia)) throw erro;
    registrarEvento('erro', 'supabase_falhou', {
      operacao: erro.operacao,
      codigo: erro.codigo ?? 'desconhecido',
    });
    return <p className="text-sm text-texto-suave">Não foi possível ler a última sincronia com o PC.</p>;
  }

  const saude = avaliarSincronia(ultima, agora);
  if (saude.tipo === 'em-dia') {
    return (
      <p role="status" className="text-sm text-texto-suave">
        Última sincronia com o PC: {saude.decorrido}.
      </p>
    );
  }

  return (
    <div
      role="status"
      className="flex gap-3 rounded-md border border-atencao bg-superficie px-4 py-3 text-sm text-texto"
    >
      <IconeAtencao />
      <p>
        {saude.tipo === 'nunca' ? (
          <>
            <strong className="font-bold">O PC ainda não sincronizou. </strong>
            Gere a chave em{' '}
            <Link href={ROTA_CONFIGURACOES} className="underline underline-offset-4">
              Configurações
            </Link>{' '}
            para ver aqui o estado dos projetos, as sessões e os agentes.
          </>
        ) : (
          <>
            <strong className="font-bold">A sincronia com o PC parou. </strong>
            Último envio {saude.decorrido}, mais de {LIMITE_SINCRONIA_HORAS} h atrás: o que aparece aqui pode
            estar desatualizado.
          </>
        )}
      </p>
    </div>
  );
}
