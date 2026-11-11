import { describe, expect, it } from 'vitest';
import { readStyle, saveStyle } from './chartStyle';

const store = (value: string | null) => ({ getItem: () => value });

describe('readStyle', () => {
	it('is north without storage', () => {
		expect(readStyle(null)).toBe('north');
	});
	it('is north when storage throws', () => {
		expect(readStyle({ getItem: () => { throw new Error('blocked'); } })).toBe('north');
	});
	it('is north for anything but exactly south', () => {
		expect(readStyle(store(null))).toBe('north');
		expect(readStyle(store('x'))).toBe('north');
		expect(readStyle(store('South'))).toBe('north');
	});
	it('is south when south is stored', () => {
		expect(readStyle(store('south'))).toBe('south');
	});
});

describe('saveStyle', () => {
	it('writes under the style key', () => {
		const seen: string[] = [];
		saveStyle('south', { setItem: (k: string, v: string) => void seen.push(k, v) });
		expect(seen).toEqual(['natal-vedic-style', 'south']);
	});
	it('swallows errors and null storage', () => {
		expect(() => saveStyle('north', { setItem: () => { throw new Error('full'); } })).not.toThrow();
		expect(() => saveStyle('north', null)).not.toThrow();
	});
});
