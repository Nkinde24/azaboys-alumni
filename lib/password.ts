import { randomBytes, scryptSync, timingSafeEqual } from "crypto";

const SCRYPT_N = 32768;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LENGTH = 64;

function scrypt(password: string, salt: string, length: number) {
  return scryptSync(password, salt, length, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
    maxmem: 64 * 1024 * 1024,
  });
}

/** Verify a Werkzeug scrypt hash: scrypt:N:r:p$salt$hash */
export function verifyPassword(stored: string, password: string) {
  try {
    const [method, salt, hash] = stored.split("$");
    if (!method?.startsWith("scrypt:") || !salt || !hash) return false;
    const [, n, r, p] = method.split(":");
    if (Number(n) !== SCRYPT_N || Number(r) !== SCRYPT_R || Number(p) !== SCRYPT_P) {
      const derived = scryptSync(password, salt, hash.length / 2, {
        N: Number(n),
        r: Number(r),
        p: Number(p),
        maxmem: 128 * 1024 * 1024,
      });
      const expected = Buffer.from(hash, "hex");
      return derived.length === expected.length && timingSafeEqual(derived, expected);
    }
    const expected = Buffer.from(hash, "hex");
    const derived = scrypt(password, salt, expected.length);
    return derived.length === expected.length && timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function hashPassword(password: string) {
  const salt = randomBytes(12).toString("base64url");
  const derived = scrypt(password, salt, KEY_LENGTH);
  return `scrypt:${SCRYPT_N}:${SCRYPT_R}:${SCRYPT_P}$${salt}$${derived.toString("hex")}`;
}
