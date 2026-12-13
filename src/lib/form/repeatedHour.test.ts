import { beforeAll, describe, expect, it } from 'vitest';
import { initEphemeris } from '$lib/astro/ephemeris';
import { DEFAULT_SETTINGS } from '$lib/astro/types';
import { mapFragment, mapPairFragment, readMapHash, readMapPair } from '$lib/map/mapLink';
import { addPerson, sameBirth } from '$lib/people/people';
import { pairFragment, parsePair, parseShort, shareFragment, type ShortLink } from '$lib/share/short';
import { resolveBirthTime } from '$lib/time/resolve';
import { castVedic } from '$lib/vedic/castVedic';
import { readVedicHash, vedicFragment } from '$lib/vedic/vedicLink';
import { castForm } from './castForm';
import { markBuilt, wasBuilt } from './draft';
import type { BirthFormValue, Place } from './types';

// Made-up births, as everywhere in the tests.
const wroclaw: Place = { id: 3081368, label: 'Wrocław, Poland', lat: 51.1, lon: 17.0333, tz: 'Europe/Warsaw' };
const lisbon: Place = { id: 2267057, label: 'Lisbon, Portugal', lat: 38.7167, lon: -9.1333, tz: 'Europe/Lisbon' };
/** The night the clocks went back in Poland: 02:30 came twice, at UTC+02:00 and an hour later at UTC+01:00. */
const night: BirthFormValue = { date: '1988-09-25', time: '02:30', place: wroclaw, settings: { ...DEFAULT_SETTINGS } };
const ordinary: BirthFormValue = {
	date: '1985-03-10',
	time: '09:15',
	place: lisbon,
	settings: { ...DEFAULT_SETTINGS }
};

const resolve = (f: BirthFormValue) =>
	resolveBirthTime({
		date: f.date,
		time: f.time,
		tz: f.place!.tz,
		lon: f.place!.lon,
		offsetOverrideMinutes: f.offsetOverrideMinutes,
		overlap: f.overlap
	});
/** "First" or "Second" pressed in the form: the answer is kept as that hour's offset. */
const pick = (form: BirthFormValue, hour: 'earlier' | 'later'): BirthFormValue => {
	const r = resolve(form);
	if (r.status !== 'overlap') throw new Error(`expected overlap, got ${r.status}`);
	return { ...form, offsetOverrideMinutes: hour === 'earlier' ? r.earlierOffsetMinutes : r.laterOffsetMinutes };
};
const first = pick(night, 'earlier');
const second = pick(night, 'later');
/** The same answers in people saved before they were kept as offsets. */
const savedFirst: BirthFormValue = { ...night, overlap: 'earlier' };
const savedSecond: BirthFormValue = { ...night, overlap: 'later' };

const FIRST = { jdUT: 2447429.520833, token: 'utc+0200' };
const SECOND = { jdUT: 2447429.5625, token: 'utc+0100' };
const HOURS = [
	{ name: 'First', form: first, ...FIRST },
	{ name: 'Second', form: second, ...SECOND },
	{ name: 'First, saved before', form: savedFirst, ...FIRST },
	{ name: 'Second, saved before', form: savedSecond, ...SECOND }
];

const cast = (form: BirthFormValue) => {
	const r = castForm(form, form.settings);
	if (r.kind !== 'ok') throw new Error(r.kind);
	return r;
};
/** The form a page fills in from a link, with the place it looked up. */
const opened = (link: ShortLink | null | undefined, place: Place): BirthFormValue => {
	if (!link) throw new Error('not a link');
	return {
		date: link.date,
		time: link.time,
		place,
		settings: link.settings,
		offsetOverrideMinutes: link.offsetMinutes
	};
};
const jd = (form: BirthFormValue) => cast(form).chart.input.jdUT;

beforeAll(async () => {
	await initEphemeris();
});

describe.each(HOURS)('a birth in the hour that repeats ($name)', ({ form, jdUT, token }) => {
	it('is the hour that was picked', () => expect(jd(form)).toBeCloseTo(jdUT, 5));

	it('opens the same chart from its link', () => {
		const fragment = shareFragment(cast(form).share);
		expect(fragment).toBe(`1988-09-25_0230_wrocław-3081368_mean-node_${token}`);
		expect(jd(opened(parseShort(fragment), wroclaw))).toBe(jd(form));
	});

	it('opens the same pair, as either person', () => {
		const [me, them] = [cast(form).share, cast(ordinary).share];
		const asSecond = parsePair(pairFragment(them, me));
		expect(jd(opened(asSecond?.a, lisbon))).toBe(jd(ordinary));
		expect(jd(opened(asSecond?.b, wroclaw))).toBe(jd(form));
		const asFirst = parsePair(pairFragment(me, them));
		expect(jd(opened(asFirst?.a, wroclaw))).toBe(jd(form));
		expect(jd(opened(asFirst?.b, lisbon))).toBe(jd(ordinary));
	});

	it('opens the same map, for one and for two', () => {
		const { share } = cast(form);
		expect(jd(opened(readMapHash(mapFragment(share)), wroclaw))).toBe(jd(form));
		const two = readMapPair(mapPairFragment(cast(ordinary).share, share));
		expect(jd(opened(two?.b, wroclaw))).toBe(jd(form));
	});

	it('opens the same Vedic chart', () => {
		const made = castVedic(form);
		if (made.kind !== 'ok') throw new Error(made.kind);
		const again = castVedic(opened(readVedicHash(vedicFragment(made.share)), wroclaw));
		if (again.kind !== 'ok') throw new Error(again.kind);
		expect(again.chart).toEqual(made.chart);
	});
});

describe('a picked hour is not an offset typed by hand', () => {
	const repeated = (f: BirthFormValue) => {
		const r = resolve(f);
		if (r.status !== 'ok') throw new Error(r.status);
		return { repeated: r.repeated, dst: r.dst, offsetMinutes: r.offsetMinutes };
	};

	it('is known by its offset, also in a form filled in from a link', () => {
		expect(repeated(first)).toEqual({ repeated: true, dst: true, offsetMinutes: 120 });
		expect(repeated(second)).toEqual({ repeated: true, dst: false, offsetMinutes: 60 });
		expect(repeated(savedSecond)).toEqual(repeated(second));
		const link = parseShort(shareFragment(cast(second).share));
		expect(repeated(opened(link, wroclaw))).toEqual(repeated(second));
	});

	it('any other offset, or any other time, is a typed one', () => {
		expect(repeated({ ...night, offsetOverrideMinutes: 180 }).repeated).toBe(false);
		expect(repeated({ ...night, time: '04:30', offsetOverrideMinutes: 60 }).repeated).toBe(false);
		expect(repeated({ ...ordinary, offsetOverrideMinutes: 0 }).repeated).toBe(false);
		expect(repeated(ordinary).repeated).toBe(false);
	});

	it('a typed offset still works where the zone can’t be read', () => {
		const nowhere = { ...night, place: { ...wroclaw, tz: 'Nowhere/Atlantis' }, offsetOverrideMinutes: 60 };
		expect(repeated(nowhere)).toEqual({ repeated: false, dst: false, offsetMinutes: 60 });
	});
});

describe('old zones with seconds in their offsets', () => {
	// Paris went back 9 minutes 21 seconds, to UTC, at the end of 10 March 1911.
	const paris: Place = { id: 2988507, label: 'Paris, France', lat: 48.8534, lon: 2.3488, tz: 'Europe/Paris' };
	const old: BirthFormValue = { date: '1911-03-10', time: '23:55', place: paris, settings: { ...DEFAULT_SETTINGS } };

	it('the question names whole minutes', () =>
		expect(resolve(old)).toEqual({ status: 'overlap', earlierOffsetMinutes: 9, laterOffsetMinutes: 0 }));

	it('the link opens the exact hour that was picked, though it carries minutes', () => {
		for (const [hour, seconds] of [
			['earlier', 561],
			['later', 0]
		] as const) {
			const made = cast(pick(old, hour));
			expect(made.meta.offsetSeconds).toBe(seconds);
			expect(jd({ ...old, overlap: hour })).toBe(made.chart.input.jdUT);
			expect(jd(opened(parseShort(shareFragment(made.share)), paris))).toBe(made.chart.input.jdUT);
		}
	});
});

describe('links for ordinary times', () => {
	const link = '1985-03-10_0915_lisbon-2267057_mean-node';
	it('carry no offset', () => expect(shareFragment(cast(ordinary).share)).toBe(link));
	it('carry none for an answer left over from another place', () =>
		expect(shareFragment(cast({ ...ordinary, overlap: 'later' }).share)).toBe(link));
	it('keep an offset typed by hand', () =>
		expect(shareFragment(cast({ ...ordinary, offsetOverrideMinutes: 60 }).share)).toBe(`${link}_utc+0100`));
	it('from before the fix still ask for the hour', () =>
		expect(resolve(opened(parseShort('1988-09-25_0230_wrocław-3081368_mean-node'), wroclaw)).status).toBe(
			'overlap'
		));
});

describe('My people and the charts already built', () => {
	const signs = { sun: 6, moon: 11, asc: 4 };
	const fromLink = (f: BirthFormValue) => opened(parseShort(shareFragment(cast(f).share)), wroclaw);

	it('a saved person is found again after a link, however the hour was saved', () => {
		expect(sameBirth(second, fromLink(second))).toBe(true);
		expect(sameBirth(savedSecond, fromLink(savedSecond))).toBe(true);
	});

	it('the two hours are two people', () => {
		expect(sameBirth(first, second)).toBe(false);
		const { people } = addPerson([], { name: 'Anna', me: false, form: first, signs });
		const both = addPerson(people, { name: 'Ben', me: false, form: second, signs }).people;
		expect(both.map((p) => p.name)).toEqual(['Anna', 'Ben']);
	});

	it('a chart built here counts as built after a link, and the other hour does not', () => {
		const m = new Map<string, string>();
		const storage = {
			getItem: (k: string) => m.get(k) ?? null,
			setItem: (k: string, v: string) => void m.set(k, v),
			removeItem: (k: string) => void m.delete(k)
		};
		markBuilt('home', second, storage);
		expect(wasBuilt('home', fromLink(second), storage)).toBe(true);
		expect(wasBuilt('home', first, storage)).toBe(false);
	});
});
