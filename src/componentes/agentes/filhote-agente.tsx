import type { ReactNode } from 'react';

import type { NomeFilhote } from '@/dominio/agentes/equipe';

/**
 * Bonecos dos agentes: filhotes de raposa da família da DevNine. O corpo é um
 * só; o equipamento conta o trabalho e a cor da cauda identifica cada um.
 *
 * Desenho original em SVG, sem relação com o modelo 3D da DevNine: não herda a
 * licença dele nem o bloqueio por país. O Portfolio usa os mesmos
 * desenhos (`FilhoteAgente.tsx`); mudou aqui, mude lá.
 *
 * Só atributos de apresentação do SVG, sem `style`: a CSP do Gestor bloqueia
 * estilo inline.
 */

type Equipamento = { atras?: ReactNode; meio?: ReactNode; cabeca?: ReactNode; frente?: ReactNode };

const TINTA = '#2a1620';
const PELO = '#fffaf8';
const SOMBRA = '#eadfe2';
const TRACO = { stroke: TINTA, strokeWidth: 3.5, strokeLinejoin: 'round', strokeLinecap: 'round' } as const;

/** A cauda mexe só com o ponteiro sobre o cartão (`group`), e nunca com movimento reduzido. */
const CLASSES_CAUDA =
  'origin-[145px_215px] transition-transform duration-300 ease-out group-hover:rotate-[7deg] motion-reduce:transition-none motion-reduce:group-hover:rotate-0';

const COR_DA_CAUDA: Record<NomeFilhote, string> = {
  verificador: '#3f8f5a',
  'sentinela-seguranca': '#5877a8',
  'explorador-de-contexto': '#c08a3e',
  'revisor-de-especificacao': '#7b62a8',
  'revisor-de-video': '#b8486a',
  'hacker-etico': '#8b2f4d',
  neutro: '#8d8790',
};

/** Fundo do palco de cada filhote. Classes literais: o Tailwind só gera o que lê escrito no código. */
const FUNDO: Record<NomeFilhote, string> = {
  verificador: 'bg-[#1f4a33]',
  'sentinela-seguranca': 'bg-[#24364f]',
  'explorador-de-contexto': 'bg-[#59401f]',
  'revisor-de-especificacao': 'bg-[#3b2f55]',
  'revisor-de-video': 'bg-[#5a2036]',
  'hacker-etico': 'bg-[#262324]',
  neutro: 'bg-[#37313a]',
};

const EQUIPAMENTO: Record<NomeFilhote, Equipamento> = {
  verificador: {
    frente: (
      <>
        <path d="M166 142L176 192" stroke={TINTA} strokeWidth="15" strokeLinecap="round" />
        <path d="M166 142L176 192" stroke="#b9783a" strokeWidth="8" strokeLinecap="round" />
        <circle cx="152" cy="108" r="34" fill="#d8f0ee" stroke={TINTA} strokeWidth="12" />
        <circle cx="152" cy="108" r="34" fill="none" stroke="#d9a441" strokeWidth="6" />
        <ellipse cx="152" cy="110" rx="17" ry="21" fill="#8b1f3b" />
        <ellipse cx="152" cy="111" rx="8.5" ry="15" fill={TINTA} />
        <circle cx="159" cy="101" r="6" fill="#fff" />
        <path
          d="M130 96A26 26 0 0 1 142 85"
          stroke="#fff"
          strokeWidth="5"
          fill="none"
          strokeLinecap="round"
        />
        <ellipse cx="177" cy="199" rx="14" ry="12" fill={PELO} {...TRACO} />
        <circle cx="84" cy="196" r="25" fill="#3f8f5a" {...TRACO} />
        <path
          d="M72 196L81 206L98 186"
          fill="none"
          stroke="#fff"
          strokeWidth="7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <ellipse cx="68" cy="213" rx="12" ry="10" fill={PELO} {...TRACO} />
      </>
    ),
  },
  'sentinela-seguranca': {
    cabeca: (
      <>
        <path
          d="M50 88C50 44 82 24 120 24C158 24 190 44 190 88C168 78 144 75 120 75C96 75 72 78 50 88Z"
          fill="#7f97bd"
          {...TRACO}
        />
        <path d="M113 25H127V75H113Z" fill="#d9a441" {...TRACO} />
        <path d="M120 26C112 8 130 -4 152 4C146 10 144 20 128 27Z" fill="#a52443" {...TRACO} />
        <circle cx="72" cy="72" r="4" fill={TINTA} />
        <circle cx="168" cy="72" r="4" fill={TINTA} />
      </>
    ),
    frente: (
      <>
        <path
          d="M120 164C136 172 150 174 162 172C164 208 148 232 120 244C92 232 76 208 78 172C90 174 104 172 120 164Z"
          fill="#5877a8"
          {...TRACO}
        />
        <path d="M120 174C132 180 142 182 152 181C152 208 140 225 120 234Z" fill="#7f97bd" />
        <rect x="104" y="199" width="32" height="24" rx="5" fill="#d9a441" {...TRACO} />
        <path d="M110 199V192A10 10 0 0 1 130 192V199" fill="none" {...TRACO} />
        <circle cx="120" cy="211" r="4" fill={TINTA} />
        <ellipse cx="76" cy="203" rx="12" ry="11" fill={PELO} {...TRACO} />
        <ellipse cx="164" cy="203" rx="12" ry="11" fill={PELO} {...TRACO} />
      </>
    ),
  },
  'explorador-de-contexto': {
    cabeca: (
      <>
        <path d="M80 58C80 22 98 10 120 17C142 10 160 22 160 58Z" fill="#c79a5b" {...TRACO} />
        <path d="M79 46C105 54 135 54 161 46V60H79Z" fill="#6b1e35" {...TRACO} />
        <path d="M34 66C60 50 180 50 206 66C190 82 50 82 34 66Z" fill="#d8ae70" {...TRACO} />
      </>
    ),
    frente: (
      <>
        <path d="M70 178L103 170L137 180L170 170V218L137 228L103 218L70 226Z" fill="#f2dfb4" {...TRACO} />
        <path d="M103 170V218M137 180V228" {...TRACO} />
        <path
          d="M80 212C92 196 98 208 112 200S130 190 148 202"
          fill="none"
          stroke="#a52443"
          strokeWidth="3.5"
          strokeDasharray="6 6"
        />
        <path d="M149 192L160 203M160 192L149 203" stroke="#a52443" strokeWidth="4.5" strokeLinecap="round" />
        <ellipse cx="70" cy="203" rx="12" ry="11" fill={PELO} {...TRACO} />
        <ellipse cx="170" cy="203" rx="12" ry="11" fill={PELO} {...TRACO} />
      </>
    ),
  },
  'revisor-de-especificacao': {
    cabeca: (
      <>
        <circle cx="90" cy="108" r="23" fill="#cfe3f7" fillOpacity=".3" stroke={TINTA} strokeWidth="6" />
        <circle cx="150" cy="108" r="23" fill="#cfe3f7" fillOpacity=".3" stroke={TINTA} strokeWidth="6" />
        <path
          d="M113 105Q120 99 127 105M67 104L52 99M173 104L188 99"
          fill="none"
          stroke={TINTA}
          strokeWidth="6"
          strokeLinecap="round"
        />
      </>
    ),
    frente: (
      <>
        <rect x="80" y="172" width="66" height="66" rx="5" fill="#8a6a45" {...TRACO} />
        <rect x="87" y="181" width="52" height="51" fill="#fff" {...TRACO} />
        <rect x="101" y="166" width="24" height="12" rx="4" fill="#d9a441" {...TRACO} />
        <path d="M95 194H128M95 218H120" stroke="#8d8790" strokeWidth="4" strokeLinecap="round" />
        <path d="M94 206Q100 200 106 206T118 206T130 206" fill="none" stroke="#d03a4f" strokeWidth="4" />
        <path d="M144 214L178 168L188 176L154 221L141 226Z" fill="#d03a4f" {...TRACO} />
        <ellipse cx="78" cy="205" rx="12" ry="11" fill={PELO} {...TRACO} />
        <ellipse cx="170" cy="201" rx="13" ry="11" fill={PELO} {...TRACO} />
      </>
    ),
  },
  'revisor-de-video': {
    cabeca: (
      <>
        <path d="M44 108C36 26 204 26 196 108" fill="none" stroke={TINTA} strokeWidth="15" />
        <path d="M44 108C36 26 204 26 196 108" fill="none" stroke="#b8486a" strokeWidth="8" />
        <rect x="30" y="88" width="27" height="46" rx="12" fill="#b8486a" {...TRACO} />
        <rect x="183" y="88" width="27" height="46" rx="12" fill="#b8486a" {...TRACO} />
      </>
    ),
    frente: (
      <>
        <rect x="74" y="190" width="92" height="50" rx="5" fill="#37313a" {...TRACO} />
        <g transform="rotate(-9 74 188)">
          <rect x="74" y="170" width="92" height="17" rx="3" fill="#fff" {...TRACO} />
          <path d="M84 171H98L90 186H76ZM112 171H126L118 186H104ZM140 171H154L146 186H132Z" fill={TINTA} />
        </g>
        <path d="M112 204L132 215L112 226Z" fill="#fff" />
        <ellipse cx="72" cy="212" rx="12" ry="11" fill={PELO} {...TRACO} />
        <ellipse cx="168" cy="212" rx="12" ry="11" fill={PELO} {...TRACO} />
      </>
    ),
  },
  'hacker-etico': {
    atras: (
      <>
        <path d="M66 246C54 206 62 168 88 150H152C178 168 186 206 174 246Z" fill="#37313a" {...TRACO} />
      </>
    ),
    meio: (
      <>
        <path d="M80 154C66 186 66 222 72 246H168C174 222 174 186 160 154Z" fill="#37313a" {...TRACO} />
        <path d="M120 160V200" {...TRACO} />
      </>
    ),
    cabeca: (
      <>
        <path
          fillRule="evenodd"
          d="M120 24C182 24 212 66 206 124C200 158 164 174 120 174C76 174 40 158 34 124C28 66 58 24 120 24ZM120 62C76 62 58 84 60 114C64 142 92 154 120 154C148 154 176 142 180 114C182 84 164 62 120 62Z"
          fill="#37313a"
          {...TRACO}
        />
        <path d="M56 48L46 6L92 30ZM184 48L194 6L148 30Z" fill="#37313a" {...TRACO} />
      </>
    ),
    frente: (
      <>
        <path d="M80 184H160L166 228H74Z" fill="#8d8790" {...TRACO} />
        <path d="M66 228H174V238H66Z" fill="#b8b2ba" {...TRACO} />
        <path
          d="M106 199L97 207L106 215M134 199L143 207L134 215M124 196L116 218"
          fill="none"
          stroke="#fff"
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <ellipse cx="74" cy="222" rx="12" ry="10" fill={PELO} {...TRACO} />
        <ellipse cx="166" cy="222" rx="12" ry="10" fill={PELO} {...TRACO} />
      </>
    ),
  },
  // Agente que ainda não tem desenho próprio.
  neutro: {
    frente: (
      <>
        <ellipse cx="82" cy="199" rx="14" ry="12" fill={PELO} {...TRACO} />
        <ellipse cx="158" cy="199" rx="14" ry="12" fill={PELO} {...TRACO} />
      </>
    ),
  },
};

function Olho({ x }: { x: number }) {
  return (
    <>
      <ellipse cx={x} cy="108" rx="10" ry="12.5" fill="#8b1f3b" />
      <ellipse cx={x} cy="109" rx="5" ry="9" fill={TINTA} />
      <circle cx={x + 4} cy="103" r="3.6" fill="#fff" />
    </>
  );
}

/**
 * O boneco de um agente sobre o fundo da cor dele. Decorativo: o nome do
 * agente fica sempre em texto ao lado, então o leitor de tela pula o desenho.
 *
 * @param props - Qual filhote desenhar e classes do palco (tamanho e respiro).
 * @returns O palco com o desenho.
 */
export function FilhoteAgente({ filhote, className = '' }: { filhote: NomeFilhote; className?: string }) {
  const cor = COR_DA_CAUDA[filhote];
  const equipamento = EQUIPAMENTO[filhote];
  return (
    <div aria-hidden="true" className={`flex items-end justify-center ${FUNDO[filhote]} ${className}`}>
      <svg viewBox="0 0 240 256" className="block h-auto w-full max-w-44 overflow-visible" focusable="false">
        {equipamento.atras}
        <g className={CLASSES_CAUDA}>
          <path
            d="M138 226C204 240 240 190 220 122C215 106 204 92 194 82C192 112 178 132 162 152C146 172 136 198 138 226Z"
            fill={PELO}
            {...TRACO}
          />
          <path
            d="M220 122C215 106 204 92 194 82C193 102 186 118 176 134L187 129L193 142L203 129L212 141Z"
            fill={cor}
            {...TRACO}
          />
        </g>
        <path d="M86 150C70 184 70 222 78 244H162C170 222 170 184 154 150Z" fill={PELO} {...TRACO} />
        <path d="M94 160L104 184L112 174L120 192L128 174L136 184L146 160Z" fill={SOMBRA} />
        <ellipse cx="98" cy="244" rx="20" ry="10" fill={PELO} {...TRACO} />
        <ellipse cx="142" cy="244" rx="20" ry="10" fill={PELO} {...TRACO} />
        {equipamento.meio}
        <path d="M56 86L46 12L106 48Z" fill={PELO} {...TRACO} />
        <path d="M64 70L57 32L88 51Z" fill="#e59aa9" />
        <path d="M184 86L194 12L134 48Z" fill={PELO} {...TRACO} />
        <path d="M176 70L183 32L152 51Z" fill="#e59aa9" />
        <path
          d="M120 40C166 40 192 68 192 102L203 122L186 127C173 153 147 164 120 164C93 164 67 153 54 127L37 122L48 102C48 68 74 40 120 40Z"
          fill={PELO}
          {...TRACO}
        />
        <path
          d="M120 60C113 70 113 77 120 86C127 77 127 70 120 60ZM106 68C102 75 103 80 109 85M134 68C138 75 137 80 131 85"
          fill="#a52443"
          stroke="#a52443"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <ellipse cx="72" cy="130" rx="10" ry="6" fill="#f3b9c4" />
        <ellipse cx="168" cy="130" rx="10" ry="6" fill="#f3b9c4" />
        <Olho x={90} />
        <Olho x={150} />
        <path d="M114 127H126L120 134Z" fill={TINTA} {...TRACO} />
        <path d="M120 135C118 143 110 144 106 140M120 135C122 143 130 144 134 140" fill="none" {...TRACO} />
        {equipamento.cabeca}
        {equipamento.frente}
      </svg>
    </div>
  );
}
