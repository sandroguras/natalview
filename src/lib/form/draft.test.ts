import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '$lib/astro/types';
import { markBuilt, markOwnChart, markPairNext, saveDraft, saveHomeDraft, takeDraft, takeHomeDraft, takeOwnChart, takePairNext, wasBuilt } from './draft';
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

describe('own chart across the Western and Vedic pages', () => {
	it('says the chart in the address is the visitor own once, for the exact fragment only', () => {
		const s = memory();
		markOwnChart('abc123', s);
		expect(takeOwnChart('#abc123', s)).toBe(true);
		expect(takeOwnChart('#abc123', s)).toBe(false);
	});
	it('does not claim a different chart, and forgets the mark either way', () => {
		const s = memory();
		markOwnChart('abc123', s);
		expect(takeOwnChart('#zzz999', s)).toBe(false);
		expect(takeOwnChart('#abc123', s)).toBe(false);
	});
	it('is false with no mark, an empty address or blocked storage', () => {
		expect(takeOwnChart('#abc123', memory())).toBe(false);
		const s = memory();
		markOwnChart('', s);
		expect(takeOwnChart('', s)).toBe(false);
		const blocked = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); }, removeItem: () => { throw new Error('blocked'); } };
		expect(() => markOwnChart('abc123', blocked)).not.toThrow();
		expect(takeOwnChart('#abc123', blocked)).toBe(false);
	});
});

describe('charts already built on a page in this tab', () => {
	it('remembers a chart per page', () => {
		const s = memory();
		expect(wasBuilt('home', form, s)).toBe(false);
		markBuilt('home', form, s);
		expect(wasBuilt('home', form, s)).toBe(true);
		expect(wasBuilt('vedic', form, s)).toBe(false);
	});
	it('tells a different birth or different settings apart', () => {
		const s = memory();
		markBuilt('home', form, s);
		expect(wasBuilt('home', { ...form, time: '09:16' }, s)).toBe(false);
		expect(wasBuilt('home', { ...form, settings: { ...form.settings, zodiac: 'sidereal-lahiri' } }, s)).toBe(false);
	});
	it('keeps only the latest charts, and survives blocked or broken storage', () => {
		const s = memory();
		for (let i = 0; i < 40; i++) markBuilt('home', { ...form, date: `1990-01-${String(i % 28 + 1).padStart(2, '0')}`, time: String(i) }, s);
		expect(wasBuilt('home', { ...form, date: '1990-01-01', time: '0' }, s)).toBe(false);
		expect(wasBuilt('home', { ...form, date: '1990-01-12', time: '39' }, s)).toBe(true);
		s.setItem('natal-built', '{not json');
		expect(wasBuilt('home', form, s)).toBe(false);
		markBuilt('home', form, s);
		expect(wasBuilt('home', form, s)).toBe(true);
		const blocked = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); }, removeItem: () => { throw new Error('blocked'); } };
		expect(() => markBuilt('home', form, blocked)).not.toThrow();
		expect(wasBuilt('home', form, blocked)).toBe(false);
	});
});

describe('a second person next, after crossing from the Vedic page', () => {
	it('asks the home page once, for the exact chart only', () => {
		const s = memory();
		markPairNext('abc123', s);
		expect(takePairNext('#zzz', s)).toBe(false);
		markPairNext('abc123', s);
		expect(takePairNext('#abc123', s)).toBe(true);
		expect(takePairNext('#abc123', s)).toBe(false);
	});
	it('is independent of the own-chart note', () => {
		const s = memory();
		markPairNext('abc123', s);
		expect(takeOwnChart('#abc123', s)).toBe(false);
		expect(takePairNext('#abc123', s)).toBe(true);
	});
});

describe('notes for links whose place has letters beyond ASCII', () => {
	it('match the address the browser reports percent-encoded', () => {
		const s = memory();
		markOwnChart('1990-03-10_0915_wrocław-3081368', s);
		expect(takeOwnChart('#1990-03-10_0915_wroc%C5%82aw-3081368', s)).toBe(true);
		markPairNext('1990-03-10_0915_wrocław-3081368', s);
		expect(takePairNext('#1990-03-10_0915_wroc%C5%82aw-3081368', s)).toBe(true);
	});
	it('survive a malformed escape', () => {
		const s = memory();
		markOwnChart('a%E0%A4%A', s);
		expect(takeOwnChart('#a%E0%A4%A', s)).toBe(true);
	});
});

describe('a chart already built, with its place found again from a link', () => {
	it('is the same chart when only the coordinates of the same place differ', () => {
		const s = memory();
		markBuilt('home', form, s);
		expect(wasBuilt('home', { ...form, place: { ...form.place!, lat: 50.45, lon: 30.52 } }, s)).toBe(true);
	});
	it('tells places typed as coordinates apart by those', () => {
		const s = memory();
		const typed = { ...form, place: { ...form.place!, id: null } };
		markBuilt('home', typed, s);
		expect(wasBuilt('home', typed, s)).toBe(true);
		expect(wasBuilt('home', { ...typed, place: { ...typed.place, lat: 10 } }, s)).toBe(false);
	});
});
