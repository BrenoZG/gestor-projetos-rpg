import { createHash, randomBytes } from 'node:crypto';

/** Prefixo que deixa a chave reconhecível por scanners de segredo e por quem a lê. */
const PREFIXO_CHAVE = 'pts_';
/** 32 bytes = 256 bits de entropia (ADR-0013). */
const BYTES_DA_CHAVE = 32;

/**
 * Hash guardado no banco: SHA-256 em hexadecimal, o mesmo que
 * `receber_sincronia` calcula. Basta um hash rápido sem sal porque a chave
 * tem 256 bits aleatórios: não há dicionário para atacar, como numa senha.
 *
 * @param chave - A chave inteira, com o prefixo.
 * @returns 64 caracteres hexadecimais.
 */
export function hashDaChave(chave: string): string {
  return createHash('sha256').update(chave, 'utf8').digest('hex');
}

/**
 * Sorteia uma chave de sincronia com o gerador criptográfico do Node.
 *
 * @returns A chave (mostrada ao dono uma vez) e o hash (o único que o banco guarda).
 */
export function gerarChaveSincronia(): { chave: string; hash: string } {
  const chave = `${PREFIXO_CHAVE}${randomBytes(BYTES_DA_CHAVE).toString('base64url')}`;
  return { chave, hash: hashDaChave(chave) };
}
