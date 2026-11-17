import { dev } from '$app/environment';
import { env } from '$env/dynamic/private';
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { DataKeyNotConfiguredError } from '../notConfigured';

export { DataKeyNotConfiguredError };

const PREFIX = 'v1';
const IV_BYTES = 12;
const TAG_BYTES = 16;

/**
 * Encrypts text with AES-256-GCM. The result is `v1.<iv>.<ciphertext+tag>`, base64url parts, with a fresh IV each call.
 * `aad` (the row's owner, say) is not stored but bound in: the result unseals only with the same `aad`.
 */
export function seal(plain: string, key: Uint8Array, aad?: string): string {
	const iv = randomBytes(IV_BYTES);
	const cipher = createCipheriv('aes-256-gcm', key, iv);
	if (aad !== undefined) cipher.setAAD(Buffer.from(aad, 'utf8'));
	const body = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final(), cipher.getAuthTag()]);
	return [PREFIX, iv.toString('base64url'), body.toString('base64url')].join('.');
}

/** Decrypts a string made by `seal`. Throws on a bad prefix, a wrong key, another `aad` or any changed byte. */
export function unseal(sealed: string, key: Uint8Array, aad?: string): string {
	const [prefix, ivPart, bodyPart, ...rest] = sealed.split('.');
	if (prefix !== PREFIX || ivPart === undefined || bodyPart === undefined || rest.length > 0) {
		throw new Error('Not a sealed value');
	}
	const iv = Buffer.from(ivPart, 'base64url');
	const body = Buffer.from(bodyPart, 'base64url');
	if (iv.length !== IV_BYTES || body.length < TAG_BYTES) throw new Error('Not a sealed value');
	const decipher = createDecipheriv('aes-256-gcm', key, iv);
	if (aad !== undefined) decipher.setAAD(Buffer.from(aad, 'utf8'));
	decipher.setAuthTag(body.subarray(body.length - TAG_BYTES));
	const plain = Buffer.concat([decipher.update(body.subarray(0, body.length - TAG_BYTES)), decipher.final()]);
	return plain.toString('utf8');
}

/**
 * The key for sealed data, read from PEOPLE_DATA_KEY (base64, 32 bytes). In local development a fixed key
 * stands in when the variable is missing. Anywhere else a missing or malformed key throws
 * DataKeyNotConfiguredError: the account routes then answer 503, as without a database.
 */
export function dataKey(): Uint8Array {
	const raw = env.PEOPLE_DATA_KEY;
	if (!raw) {
		if (dev) return new Uint8Array(32).fill(0x42);
		throw new DataKeyNotConfiguredError('PEOPLE_DATA_KEY is not set');
	}
	const key = Buffer.from(raw, 'base64');
	if (key.length !== 32) throw new DataKeyNotConfiguredError('PEOPLE_DATA_KEY must decode to 32 bytes');
	return key;
}
