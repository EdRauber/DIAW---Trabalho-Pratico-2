import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const derivarChave = promisify(scrypt);
const tamanhoChave = 64;

export async function criarSenhaHash(senha) {
  const sal = randomBytes(16).toString('hex');
  const chave = await derivarChave(senha, sal, tamanhoChave);
  return `${sal}:${chave.toString('hex')}`;
}

export async function conferirSenha(senha, senhaHash) {
  const [sal, hash] = senhaHash.split(':');
  const chave = await derivarChave(senha, sal, tamanhoChave);
  return timingSafeEqual(chave, Buffer.from(hash, 'hex'));
}
