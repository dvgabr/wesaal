/**
 * Authenticated encryption for local backups.
 *
 * AES-256-GCM with a PBKDF2-SHA256 key derived from the user's password, a
 * fresh 16-byte salt and a fresh 12-byte nonce per export. The file carries its
 * own format and version so a future change can migrate instead of guessing.
 *
 * Everything happens on the device. No password, key or plaintext ever leaves
 * it, and this is not obfuscation dressed as encryption: the ciphertext is
 * authenticated, so a wrong password and a tampered file both fail loudly.
 */
import { gcm } from '@noble/ciphers/aes.js';
import { pbkdf2 } from '@noble/hashes/pbkdf2.js';
import { sha256 } from '@noble/hashes/sha2.js';

import { translate, type Language } from '../i18n/strings';

export const BACKUP_FORMAT = 'dhikra-backup';
export const BACKUP_VERSION = 1;
export const PBKDF2_ITERATIONS = 120_000;

const SALT_BYTES = 16;
const NONCE_BYTES = 12;

export type RandomBytes = (length: number) => Uint8Array;

export interface EncryptedBackupFile {
  format: typeof BACKUP_FORMAT;
  version: number;
  kdf: { name: 'PBKDF2-SHA256'; iterations: number; salt: string };
  cipher: { name: 'AES-256-GCM'; nonce: string };
  /** base64 of ciphertext with the GCM tag appended. */
  payload: string;
}

export class BackupError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BackupError';
  }
}

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

export function bytesToBase64(bytes: Uint8Array): string {
  let out = '';
  for (let index = 0; index < bytes.length; index += 3) {
    const a = bytes[index] ?? 0;
    const b = bytes[index + 1] ?? 0;
    const c = bytes[index + 2] ?? 0;
    const triple = (a << 16) | (b << 8) | c;
    out += ALPHABET[(triple >> 18) & 63];
    out += ALPHABET[(triple >> 12) & 63];
    out += index + 1 < bytes.length ? ALPHABET[(triple >> 6) & 63] : '=';
    out += index + 2 < bytes.length ? ALPHABET[triple & 63] : '=';
  }
  return out;
}

export function base64ToBytes(value: string): Uint8Array {
  const clean = value.replace(/[^A-Za-z0-9+/]/g, '');
  const bytes: number[] = [];
  for (let index = 0; index < clean.length; index += 4) {
    const chunk = [0, 1, 2, 3].map((offset) => ALPHABET.indexOf(clean[index + offset] ?? 'A'));
    const [a = 0, b = 0, c = 0, d = 0] = chunk;
    const triple = (a << 18) | (b << 12) | (c << 6) | d;
    bytes.push((triple >> 16) & 255);
    if (index + 2 < clean.length) bytes.push((triple >> 8) & 255);
    if (index + 3 < clean.length) bytes.push(triple & 255);
  }
  return new Uint8Array(bytes);
}

function deriveKey(password: string, salt: Uint8Array, iterations: number): Uint8Array {
  return pbkdf2(sha256, password.normalize('NFKC'), salt, { c: iterations, dkLen: 32 });
}

function assertPassword(password: string, language: Language): void {
  if (password.trim().length < 8) {
    throw new BackupError(translate(language, 'backup.passwordShort'));
  }
}

export function encryptBackup(
  data: unknown,
  password: string,
  random: RandomBytes,
  language: Language = 'ar',
  iterations: number = PBKDF2_ITERATIONS,
): string {
  assertPassword(password, language);

  const salt = random(SALT_BYTES);
  const nonce = random(NONCE_BYTES);
  if (salt.length !== SALT_BYTES || nonce.length !== NONCE_BYTES) {
    throw new BackupError(translate(language, 'backupCrypto.randomLength'));
  }

  const key = deriveKey(password, salt, iterations);
  const plaintext = new TextEncoder().encode(JSON.stringify(data));
  const sealed = gcm(key, nonce).encrypt(plaintext);

  const file: EncryptedBackupFile = {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    kdf: { name: 'PBKDF2-SHA256', iterations, salt: bytesToBase64(salt) },
    cipher: { name: 'AES-256-GCM', nonce: bytesToBase64(nonce) },
    payload: bytesToBase64(sealed),
  };

  return JSON.stringify(file, null, 2);
}

export function decryptBackup(
  serialized: string,
  password: string,
  language: Language = 'ar',
): unknown {
  let parsed: EncryptedBackupFile;
  try {
    parsed = JSON.parse(serialized) as EncryptedBackupFile;
  } catch {
    throw new BackupError(translate(language, 'backupCrypto.notValid'));
  }

  if (parsed?.format !== BACKUP_FORMAT) {
    throw new BackupError(translate(language, 'backupCrypto.notOurs'));
  }
  if (parsed.version !== BACKUP_VERSION) {
    throw new BackupError(translate(language, 'backupCrypto.badVersion'));
  }
  if (parsed.kdf?.name !== 'PBKDF2-SHA256' || parsed.cipher?.name !== 'AES-256-GCM') {
    throw new BackupError(translate(language, 'backupCrypto.unknownCipher'));
  }

  const salt = base64ToBytes(parsed.kdf.salt);
  const nonce = base64ToBytes(parsed.cipher.nonce);
  if (salt.length !== SALT_BYTES || nonce.length !== NONCE_BYTES) {
    throw new BackupError(translate(language, 'backupCrypto.corrupt'));
  }

  const key = deriveKey(password, salt, parsed.kdf.iterations);
  const sealed = base64ToBytes(parsed.payload);

  let opened: Uint8Array;
  try {
    opened = gcm(key, nonce).decrypt(sealed);
  } catch {
    // GCM cannot tell a wrong key from a modified file, and neither can we.
    throw new BackupError(translate(language, 'backupCrypto.wrongPassword'));
  }

  try {
    return JSON.parse(new TextDecoder().decode(opened)) as unknown;
  } catch {
    throw new BackupError(translate(language, 'backupCrypto.unreadable'));
  }
}
