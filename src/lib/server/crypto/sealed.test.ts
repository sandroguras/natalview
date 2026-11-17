import { randomBytes } from 'node:crypto';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// The environment is mocked per test through this shared state, so each test can pick dev or production
// and set or clear PEOPLE_DATA_KEY.
const state = vi.hoisted(() => ({ dev: true, env: {} as Record<string, string | undefined> }));

vi.mock('$app/environment', () => ({
	get dev() {
		return state.dev;
	},
	building: false,
	browser: false,
	version: 'test'
}));

vi.mock('$env/dynamic/private', () => ({
	get env() {
		return state.env;
	}
}));

import { isNotConfigured } from '../notConfigured';
import { dataKey, seal, unseal } from './sealed';

const key = randomBytes(32);
const catchError = (fn: () => unknown): unknown => {
	try {
		fn();
	} catch (e) {
		return e;
	}
	return null;
};
const otherKey = randomBytes(32);

beforeEach(() => {
	state.dev = true;
	state.env = {};
});

describe('seal and unseal', () => {
	it('round trips a Cyrillic and emoji string', () => {
		const text = 'Привет, мир 🌙✨';
		expect(unseal(seal(text, key), key)).toBe(text);
	});

	it('gives different output for the same text (fresh IV each call)', () => {
		expect(seal('same text', key)).not.toBe(seal('same text', key));
	});

	it('starts with the v1 prefix and has three base64url parts', () => {
		const parts = seal('x', key).split('.');
		expect(parts).toHaveLength(3);
		expect(parts[0]).toBe('v1');
		for (const part of parts.slice(1)) expect(part).toMatch(/^[A-Za-z0-9_-]+$/);
	});

	it('throws when unsealed with another key', () => {
		expect(() => unseal(seal('secret', key), otherKey)).toThrow();
	});

	it('throws when one character of the ciphertext part is changed', () => {
		const sealed = seal('secret', key);
		const [prefix, iv, body] = sealed.split('.');
		const flipped = body[0] === 'A' ? 'B' + body.slice(1) : 'A' + body.slice(1);
		expect(() => unseal(`${prefix}.${iv}.${flipped}`, key)).toThrow();
	});

	it('with an aad, unseals only with the same one', () => {
		const sealed = seal('secret', key, 'user-1');
		expect(sealed.startsWith('v1.')).toBe(true);
		expect(unseal(sealed, key, 'user-1')).toBe('secret');
		expect(() => unseal(sealed, key, 'user-2')).toThrow();
		expect(() => unseal(sealed, key)).toThrow();
		expect(() => unseal(seal('secret', key), key, 'user-1')).toThrow();
	});

	it('throws on a v2 prefix', () => {
		const [, iv, body] = seal('secret', key).split('.');
		expect(() => unseal(`v2.${iv}.${body}`, key)).toThrow();
	});
});

describe('dataKey', () => {
	it('returns the 32 bytes of a valid base64 key', () => {
		const raw = randomBytes(32);
		state.env = { PEOPLE_DATA_KEY: raw.toString('base64') };
		const result = dataKey();
		expect(result).toBeInstanceOf(Uint8Array);
		expect(result.length).toBe(32);
		expect(Buffer.from(result).equals(raw)).toBe(true);
	});

	it('a key that decodes to 16 bytes is "not configured" (the routes answer 503)', () => {
		state.dev = false;
		state.env = { PEOPLE_DATA_KEY: randomBytes(16).toString('base64') };
		expect(() => dataKey()).toThrow();
		expect(isNotConfigured(catchError(dataKey))).toBe(true);
	});

	it('returns 32 bytes of 0x42 in dev without the variable', () => {
		state.dev = true;
		state.env = {};
		const result = dataKey();
		expect(result.length).toBe(32);
		expect(Buffer.from(result).equals(Buffer.alloc(32, 0x42))).toBe(true);
	});

	it('outside dev without the variable, throws a "not configured" error', () => {
		state.dev = false;
		state.env = {};
		expect(() => dataKey()).toThrow();
		expect(isNotConfigured(catchError(dataKey))).toBe(true);
	});
});
