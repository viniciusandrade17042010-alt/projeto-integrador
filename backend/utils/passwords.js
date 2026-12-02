// Utilitarios de hash seguro e compatibilidade com senhas antigas.
import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCallback);
const KEY_LENGTH = 64;

export async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const key = await scrypt(password, salt, KEY_LENGTH);
  return `scrypt$${salt}$${key.toString('hex')}`;
}

export async function verifyPassword(password, storedHash) {
  if (typeof storedHash !== 'string') return { valid: false, needsRehash: false };

  const [scheme, salt, storedKey] = storedHash.split('$');
  if (scheme !== 'scrypt' || !salt || !storedKey) {
    return {
      valid: password === storedHash,
      needsRehash: password === storedHash
    };
  }

  const expectedKey = Buffer.from(storedKey, 'hex');
  if (expectedKey.length !== KEY_LENGTH) return { valid: false, needsRehash: false };

  const derivedKey = await scrypt(password, salt, KEY_LENGTH);
  return {
    valid: timingSafeEqual(expectedKey, derivedKey),
    needsRehash: false
  };
}
