// Client-side accidental-access gate helper (no database or server API required).
// Note: Because verification runs in the browser, this deters accidental visits only
// and does not provide real server-side authentication or protect sensitive secrets.

const GATE_SALT = '5327b3183e8b534cd72f735aa37aeb9a';
const EXPECTED_DIGEST_HEX = '85882a4a8bbdd179fffcd3f71bb89d410d268def85b669f3a5b5060c71572184';

const MAX_FAILED_ATTEMPTS = 5;
const COOLDOWN_MS = 30 * 1000;

let failedAttempts = 0;
let cooldownUntil = 0;

const toHex = (buffer: ArrayBuffer): string => {
  const bytes = new Uint8Array(buffer);
  let hex = '';
  for (let i = 0; i < bytes.length; i += 1) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
};

const safeEqualHex = (a: string, b: string): boolean => {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
};

export interface GateCheckResult {
  ok: boolean;
  reason?: 'empty' | 'invalid' | 'cooldown' | 'unsupported';
  retryAfterSec?: number;
}

export const getCooldownSeconds = (): number => {
  const remainingMs = cooldownUntil - Date.now();
  return remainingMs > 0 ? Math.ceil(remainingMs / 1000) : 0;
};

export const verifyAccessPasscode = async (input: string): Promise<GateCheckResult> => {
  const remainingSec = getCooldownSeconds();
  if (remainingSec > 0) {
    return { ok: false, reason: 'cooldown', retryAfterSec: remainingSec };
  }

  const trimmed = input.trim();
  if (!trimmed) {
    return { ok: false, reason: 'empty' };
  }

  if (typeof globalThis.crypto?.subtle?.digest !== 'function') {
    return { ok: false, reason: 'unsupported' };
  }

  const payload = new TextEncoder().encode(`${GATE_SALT}:${trimmed}`);
  const digestBuffer = await globalThis.crypto.subtle.digest('SHA-256', payload);
  const digestHex = toHex(digestBuffer);

  if (safeEqualHex(digestHex, EXPECTED_DIGEST_HEX)) {
    failedAttempts = 0;
    cooldownUntil = 0;
    return { ok: true };
  }

  failedAttempts += 1;
  if (failedAttempts >= MAX_FAILED_ATTEMPTS) {
    failedAttempts = 0;
    cooldownUntil = Date.now() + COOLDOWN_MS;
    return { ok: false, reason: 'cooldown', retryAfterSec: Math.ceil(COOLDOWN_MS / 1000) };
  }

  return { ok: false, reason: 'invalid' };
};
