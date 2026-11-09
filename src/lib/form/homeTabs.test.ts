import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { initEphemeris } from '$lib/astro/ephemeris';
import { DEFAULT_SETTINGS } from '$lib/astro/types';
import en from '$lib/i18n/messages/en';
import { decodeShare } from '$lib/share/link';
import { parsePair, parseShort, shareFragment } from '$lib/share/short';
import { castForm } from './castForm';
import { chipLabels, firstPersonReady, formSunSign, isTabHash, pairStepFor, precheckPair, TAB_HASH } from './homeTabs';
import type { BirthFormValue } from './types';

const lisbon = { id: 2267057, label: 'Lisbon, Lisbon, Portugal', lat: 38.7167, lon: -9.1333, tz: 'Europe/Lisbon' };
const form = (over: Partial<BirthFormValue> = {}): BirthFormValue => ({
	date: '1992-06-03', time: '07:40', place: lisbon, settings: { ...DEFAULT_SETTINGS }, ...over
});
const sunOf = (f: BirthFormValue) => {
	const r = castForm(f, f.settings);
	if (r.kind !== 'ok') throw new Error(r.kind);
	return r.chart.points.find((p) => p.id === 'sun')!.sign;
};

beforeAll(async () => {
	await initEphemeris();
});

describe('the Compatibility tab address', () => {
	it('knows its own hash, with or without "#"', () => {
		expect(isTabHash('#compatibility')).toBe(true);
		expect(isTabHash('compatibility')).toBe(true);
	});

	it('is not fooled by other hashes', () => {
		const r = castForm(form(), DEFAULT_SETTINGS);
		if (r.kind !== 'ok') throw new Error(r.kind);
		for (const h of ['', '#', '#compat', '#compatibility2', `#${shareFragment(r.share)}`]) expect(isTabHash(h)).toBe(false);
	});

	it('is spotted before the page is drawn, so the Natal chart tab never flashes first', () => {
		// app.html cannot import TAB_HASH: its early script must name the same hash.
		const html = readFileSync('src/app.html', 'utf8');
		expect(html).toContain(`location.hash === '#${TAB_HASH}'`);
		expect(html).toContain('data-tab-pending');
	});

	it('never opens as a chart or a pair', () => {
		expect(parsePair('#compatibility')).toBeNull();
		expect(parseShort('#compatibility')).toBeNull();
		expect(decodeShare('#compatibility')).toBeNull();
	});
});

describe('formSunSign', () => {
	it('reads the Sun sign from the date alone', () => {
		expect(formSunSign(form({ place: null, time: '12:00' }), 'tropical')).toBe(2); // Gemini
		expect(formSunSign(form({ place: null, time: '12:00' }), 'sidereal-lahiri')).toBe(1); // Taurus
	});

	it('has no sign without a full date', () => {
		expect(formSunSign(form({ date: '1992-06-' }), 'tropical')).toBeNull();
		expect(formSunSign(form({ date: '' }), 'tropical')).toBeNull();
	});

	it('matches the cast chart on a cusp day once time and place are in', () => {
		// The Sun enters Cancer early on 21 June 1992 (UTC); at 01:00 in Lisbon it is still in Gemini, at noon not.
		const early = form({ date: '1992-06-21', time: '01:00' });
		expect(formSunSign(early, 'tropical')).toBe(sunOf(early));
		expect(formSunSign({ ...early, place: null }, 'tropical')).not.toBe(sunOf(early));
	});

	it('follows an unknown birth time like the chart does', () => {
		const f = form({ time: null });
		expect(formSunSign(f, 'tropical')).toBe(sunOf(f));
	});
});

describe('chipLabels', () => {
	it('names people by their Sun signs, numbered when they share one', () => {
		expect(chipLabels(2, 5, en)).toEqual({ a: 'Gemini', b: 'Virgo' });
		expect(chipLabels(2, 2, en)).toEqual({ a: 'Gemini 1', b: 'Gemini 2' });
	});

	it('says "First person" and "Second person" until a date is typed', () => {
		expect(chipLabels(null, null, en)).toEqual({ a: 'First person', b: 'Second person' });
		expect(chipLabels(2, null, en)).toEqual({ a: 'Gemini', b: 'Second person' });
		expect(chipLabels(null, 5, en)).toEqual({ a: 'First person', b: 'Virgo' });
	});
});

describe('precheckPair', () => {
	it('passes two complete people', () => {
		expect(precheckPair(form(), form({ date: '1990-03-10' }))).toBe('ok');
	});

	it('stops on a second person who cannot be cast, before anything is shown', () => {
		expect(precheckPair(form(), form({ place: { ...lisbon, tz: 'Not/AZone' } }))).toBe('timeZone');
	});

	it('stops on an incomplete first person', () => {
		expect(precheckPair(form({ place: null }), form())).toBe('incomplete');
	});
});

describe('the step the Compatibility tab shows', () => {
	it('knows a first person who can be cast', () => {
		expect(firstPersonReady(form())).toBe(true);
		expect(firstPersonReady(form({ time: null }))).toBe(true);
	});

	it('knows a first person who cannot be cast yet', () => {
		expect(firstPersonReady(form({ place: null }))).toBe(false);
		expect(firstPersonReady(form({ date: '1992-06-' }))).toBe(false);
		expect(firstPersonReady(form({ date: '2999-01-01' }))).toBe(false);
		// Lisbon has no 01:30 on 29 March 1992 (clocks went forward): the form asks which time was meant.
		expect(firstPersonReady(form({ date: '1992-03-29', time: '01:30' }))).toBe(false);
	});

	it('stays on step 2 only while the first person can be cast', () => {
		expect(pairStepFor(2, form())).toBe(2);
		expect(pairStepFor(2, form({ place: null }))).toBe(1);
		expect(pairStepFor(1, form())).toBe(1);
	});
});
