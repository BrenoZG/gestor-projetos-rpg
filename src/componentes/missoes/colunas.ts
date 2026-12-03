import { FASES_PROJETO, ROTULOS_FASE, type FaseProjeto } from '@/dominio/missoes/campos';

export type ColunaQuadro = { id: FaseProjeto; titulo: string; vazio: string; detalhe: string };

/** O que dizer em cada coluna vazia: o próximo passo, não só "nada aqui". */
const VAZIOS: Readonly<Record<FaseProjeto, { vazio: string; detalhe: string }>> = {
  ideia: { vazio: 'Nenhuma ideia guardada.', detalhe: 'Registre uma ideia para ela não ficar só na cabeça.' },
  desenho: { vazio: 'Nada em desenho.', detalhe: 'Mova para cá o que está sendo planejado.' },
  desenvolvimento: { vazio: 'Nada em desenvolvimento.', detalhe: 'Arraste um projeto para cá ou use Mover.' },
  pronto: { vazio: 'Nada pronto ainda.', detalhe: 'O que foi entregue e ainda não está no ar.' },
  em_producao: { vazio: 'Nada em produção.', detalhe: 'O que está no ar e sendo usado.' },
  pausado: { vazio: 'Nada pausado.', detalhe: 'Pausar tira o projeto da lista de parados.' },
  encerrado: { vazio: 'Nada encerrado.', detalhe: 'Projetos que você decidiu não continuar.' },
};

/** Uma coluna por fase (D3), na ordem da tela. */
export const COLUNAS: readonly ColunaQuadro[] = FASES_PROJETO.map((fase) => ({
  id: fase,
  titulo: ROTULOS_FASE[fase],
  ...VAZIOS[fase],
}));

export const TITULOS_COLUNA: Readonly<Record<FaseProjeto, string>> = ROTULOS_FASE;

/** Atrasos de entrada em cascata (camada de transição); depois do 6º item, sem atraso. */
const ATRASOS = [
  '[animation-delay:80ms]',
  '[animation-delay:160ms]',
  '[animation-delay:240ms]',
  '[animation-delay:320ms]',
  '[animation-delay:400ms]',
  '[animation-delay:480ms]',
];

export const atraso = (indice: number) => ATRASOS[indice] ?? '';
