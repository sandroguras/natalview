import { describe, expect, it } from 'vitest';
import { INCOGNITO_KEY, readIncognito, writeIncognito } from './incognito';

const memory = () => {
	const m = new Map<string, string>();
	return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m };
};

describe('incognito, remembered', () => {
	it('is off until set, then remembered', () => {
		const s = memory();
		expect(readIncognito(s)).toBe(false);
		writeIncognito(s, true);
		expect(readIncognito(s)).toBe(true);
		writeIncognito(s, false);
		expect(readIncognito(s)).toBe(false);
	});
	it('stores one flag and nothing else', () => {
		const s = memory();
		writeIncognito(s, true);
		expect([...s.m.entries()]).toEqual([[INCOGNITO_KEY, '1']]);
	});
	it('is off without storage, or when storage refuses', () => {
		expect(readIncognito(undefined)).toBe(false);
		const refusing = { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('denied'); } };
		expect(readIncognito(refusing)).toBe(false);
		expect(() => writeIncognito(refusing, true)).not.toThrow();
	});
});
