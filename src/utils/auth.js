/**
 * Lightweight client-side password hashing for the local demo environment.
 * shortcut: browser-only MVP auth — replace with server-side API + bcrypt/argon2 + HttpOnly sessions before production deployment.
 */

const DEMO_SALT = 'thanhtraso-p1-demo:';

// Fallback deterministic digest only when crypto.subtle is unavailable (e.g. non-HTTPS LAN preview).
function fallbackDigest(input) {
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `fb_${(h2 >>> 0).toString(16).padStart(8, '0')}${(h1 >>> 0).toString(16).padStart(8, '0')}`;
}

export async function hashPassword(plainPassword) {
  const salted = DEMO_SALT + String(plainPassword ?? '');
  if (typeof globalThis.crypto?.subtle?.digest === 'function') {
    const bytes = new TextEncoder().encode(salted);
    const buf = await globalThis.crypto.subtle.digest('SHA-256', bytes);
    const hex = Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    return `sha256_${hex}`;
  }
  return fallbackDigest(salted);
}

export async function verifyPassword(plainPassword, storedHash) {
  if (!storedHash) return false;
  const candidate = await hashPassword(plainPassword);
  if (candidate === storedHash) return true;
  // Support fallback hash match when switching contexts.
  return fallbackDigest(DEMO_SALT + String(plainPassword ?? '')) === storedHash;
}
