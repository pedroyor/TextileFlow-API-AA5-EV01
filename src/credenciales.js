import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const derivarClave = promisify(scrypt);
const opciones = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const longitudHash = 64;
const credencialFicticia = {
  sal: '00000000000000000000000000000000',
  hash: '00'.repeat(longitudHash),
};

export async function protegerContrasena(contrasena) {
  // Cada registro recibe una sal aleatoria, aunque se repita la contraseña.
  const sal = randomBytes(16).toString('hex');
  const hash = await derivarClave(contrasena, Buffer.from(sal, 'hex'), longitudHash, opciones);
  return { sal, hash: hash.toString('hex') };
}

export async function verificarContrasena(contrasena, cuenta) {
  // Se calcula un hash incluso si la cuenta no existe, para reducir diferencias de tiempo.
  const { sal, hash } = cuenta ?? credencialFicticia;
  const recibido = await derivarClave(contrasena, Buffer.from(sal, 'hex'), longitudHash, opciones);
  const coincide = timingSafeEqual(recibido, Buffer.from(hash, 'hex'));
  return cuenta !== null && coincide;
}
