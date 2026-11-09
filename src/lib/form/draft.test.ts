import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '$lib/astro/types';
import { saveDraft, saveHomeDraft, takeDraft, takeHomeDraft } from './draft';
import type { BirthFormValue } from './types';

const memory = () => {
	const m = new Map<string, string>();
	return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
};
const form: BirthFormValue = {
	date: '1990-03-10', time: '09:15', settings: { ...DEFAULT_SETTINGS },
	place: { id: 703448, label: 'Kyiv, Kyiv City, Ukraine', lat: 50.4547, lon: 30.5238, tz: 'Europe/Kyiv' }
};

describe('form draft across a language switch', () => {
	it('hands the typed form to the next page once', () => {
		const s = memory();
		saveDraft(form, s);
		expect(takeDraft(s)).toEqual(form);
		expect(takeDraft(s)).toBeNull();
	});
	it('ignores an empty form', () => {
		const s = memory();
		saveDraft({ date: '', time: '12:00', place: null, settings: { ...DEFAULT_SETTINGS } }, s);
		expect(takeDraft(s)).toBeNull();
	});
	it('ignores junk and storage that throws', () => {
		const s = memory();
		s.setItem('natal-form-draft', '{not json');
		expect(takeDraft(s)).toBeNull();
		const broken = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); }, removeItem: () => {} };
		expect(() => saveDraft(form, broken)).not.toThrow();
		expect(takeDraft(broken)).toBeNull();
	});
});

describe('home tab and second person across a language switch', () => {
	it('hands the tab, the step and the second person over once', () => {
		const s = memory();
		const d = { tab: 'pair' as const, step: 2 as const, b: { ...form, date: '1992-06-03' } };
		saveHomeDraft(d, s);
		expect(takeHomeDraft(s)).toEqual(d);
		expect(takeHomeDraft(s)).toBeNull();
	});
	it('keeps the single tab with no second person', () => {
		const s = memory();
		saveHomeDraft({ tab: 'single', step: 1, b: null }, s);
		expect(takeHomeDraft(s)).toEqual({ tab: 'single', step: 1, b: null });
	});
	it('ignores junk and storage that throws', () => {
		const s = memory();
		s.setItem('natal-home-draft', '{"tab":"other","step":7}');
		expect(takeHomeDraft(s)).toBeNull();
		const broken = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); }, removeItem: () => {} };
		expect(() => saveHomeDraft({ tab: 'pair', step: 1, b: null }, broken)).not.toThrow();
		expect(takeHomeDraft(broken)).toBeNull();
	});
});
