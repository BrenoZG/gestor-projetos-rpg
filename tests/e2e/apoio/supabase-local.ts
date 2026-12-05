import { execSync } from 'node:child_process';

/**
 * Endereço e chaves do Supabase LOCAL, lidos da própria CLI (`supabase status`).
 * As chaves são as de demonstração, iguais em toda instalação local.
 */
export type SupabaseLocal = { url: string; chavePublica: string; chaveSecreta: string };

/** `project_id` de `supabase/config.toml`: dá nome aos contêineres da stack local. */
const PROJETO_LOCAL = 'gestor-projetos-rpg';

const FORMATO_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/**
 * Apaga os dados da sincronia (2.1) do usuário de teste no banco LOCAL. O
 * usuário só lê essas tabelas e a chave secreta não tem GRANT nas tabelas do
 * app (migração revogar_exposicao_padrao), por isso a limpeza vai pelo `psql`
 * do contêiner local, sem mudar permissão nenhuma.
 *
 * @param idDoUsuario - Id do usuário de teste (conferido como UUID antes de entrar no SQL).
 * @throws {Error} Se o id não for um UUID ou se o `psql` falhar.
 */
export function limparSincroniaLocal(idDoUsuario: string): void {
  if (!FORMATO_UUID.test(idDoUsuario)) throw new Error('E2E recusado: id de usuário inválido.');
  const sql = ['sinc_registros', 'sinc_sessoes', 'sinc_agentes', 'sinc_projetos', 'chaves_sincronia']
    .map((tabela) => `delete from public.${tabela} where user_id = '${idDoUsuario}';`)
    .join(' ');
  execSync(`docker exec supabase_db_${PROJETO_LOCAL} psql -U postgres -v ON_ERROR_STOP=1 -q -c "${sql}"`, {
    stdio: ['ignore', 'ignore', 'pipe'],
  });
}

/** Usuário fictício do Supabase local; domínio reservado, nunca recebe e-mail. */
export const EMAIL_TESTE = 'e2e@exemplo.invalid';

/** Só estes hosts são aceitos: o E2E apaga dados do usuário de teste. */
const HOSTS_LOCAIS = new Set(['127.0.0.1', 'localhost']);

/**
 * Lê a configuração do Supabase local.
 *
 * @returns URL da API e as chaves pública e secreta.
 * @throws {Error} Se a stack local não estiver no ar ou se a URL não for local
 *   (proteção contra rodar a limpeza de dados num banco de verdade).
 */
export function lerSupabaseLocal(): SupabaseLocal {
  const saida = execSync('npx supabase status -o json', {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  });
  const status = JSON.parse(saida) as Record<string, string>;
  const url = status.API_URL;
  if (!url || !HOSTS_LOCAIS.has(new URL(url).hostname)) {
    throw new Error(`E2E recusado: o Supabase precisa ser local (recebido: ${url ?? 'nenhum'}).`);
  }
  if (!status.PUBLISHABLE_KEY || !status.SECRET_KEY) {
    throw new Error('E2E recusado: a CLI não informou as chaves do Supabase local.');
  }
  return { url, chavePublica: status.PUBLISHABLE_KEY, chaveSecreta: status.SECRET_KEY };
}
