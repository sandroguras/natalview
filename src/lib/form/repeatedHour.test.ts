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
import { dropPickedHour, hourPicked, offsetFromLink, pickHour } from './repeatedHour';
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
/** "First" or "Second" pressed in the form. */
const pick = (form: BirthFormValue, hour: 'earlier' | 'later'): BirthFormValue => {
	const r = resolve(form);
	if (r.status !== 'overlap') throw new Error(`expected overlap, got ${r.status}`);
	const picked = { ...form };
	pickHour(picked, hour, hour === 'earlier' ? r.earlierOffsetMinutes : r.laterOffsetMinutes);
	return picked;
};
const first = pick(night, 'earlier');
const second = pick(night, 'later');
/** The same answers in people saved before the hour's offset was kept with them. */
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
	return { date: link.date, time: link.time, place, settings: link.settings, ...offsetFromLink(link, place) };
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
	const link = (f: BirthFormValue) => opened(parseShort(shareFragment(cast(f).share)), wroclaw);
	const picked = (f: BirthFormValue) => hourPicked(f, resolve(f));
	/** Another time or place entered in the form. */
	const change = (f: BirthFormValue, to: Partial<BirthFormValue>) => {
		const next = { ...f };
		dropPickedHour(next, resolve(next));
		return Object.assign(next, to);
	};

	it('is known as picked, also in a form filled in from a link or saved before', () => {
		for (const f of [first, second, savedFirst, savedSecond]) {
			expect(picked(f)).toBe(true);
			expect(picked(link(f))).toBe(true);
		}
	});

	it('shows summer time for the first hour only', () => {
		expect(resolve(first)).toMatchObject({ dst: true, offsetMinutes: 120 });
		expect(resolve(second)).toMatchObject({ dst: false, offsetMinutes: 60 });
	});

	it('is dropped with another time or place, and asked for again', () => {
		for (const f of [first, second, link(first), link(second), savedFirst]) {
			expect(resolve(change(f, { time: '04:30' }))).toMatchObject({ status: 'ok', offsetMinutes: 60 });
			expect(resolve(change(f, { time: null }))).toMatchObject({ status: 'ok', offsetMinutes: 60 });
			expect(resolve(change(f, { place: lisbon }))).toMatchObject({ status: 'ok', offsetMinutes: 0 });
			expect(resolve(change(change(f, { time: '04:30' }), { time: '02:30' })).status).toBe('overlap');
		}
	});

	it('an offset typed by hand stays, also when the time passes through the repeated hour as it is typed', () => {
		// 12:30 to 22:30: the first "2" makes it 02:30, where the typed offset is also the first hour's.
		const typed: BirthFormValue = { ...night, time: '12:30', offsetOverrideMinutes: 120 };
		const passing = change(typed, { time: '02:30' });
		expect(picked(passing)).toBe(false);
		const done = change(passing, { time: '22:30' });
		expect(done.offsetOverrideMinutes).toBe(120);
		expect(picked(done)).toBe(false);
	});

	it('a link with any other offset, or for any other time, has one typed by hand', () => {
		const at = (time: string, offsetMinutes?: number) =>
			offsetFromLink({ date: night.date, time, offsetMinutes }, wroclaw);
		expect(at('02:30', 180)).toEqual({ offsetOverrideMinutes: 180 });
		expect(at('04:30', 60)).toEqual({ offsetOverrideMinutes: 60 });
		expect(at('02:30')).toEqual({});
		expect(at('04:30')).toEqual({});
	});

	it('a typed offset still works where the zone can’t be read', () => {
		const nowhere = { ...wroclaw, tz: 'Nowhere/Atlantis' };
		expect(offsetFromLink({ date: night.date, time: night.time, offsetMinutes: 60 }, nowhere)).toEqual({
			offsetOverrideMinutes: 60
		});
		expect(resolve({ ...night, place: nowhere, offsetOverrideMinutes: 60 })).toMatchObject({
			status: 'ok',
			repeated: false,
			offsetMinutes: 60
		});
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
		expect(sameBirth(savedFirst, fromLink(savedFirst))).toBe(true);
		// The way around the bug: the hour's offset typed by hand.
		expect(sameBirth({ ...night, offsetOverrideMinutes: 60 }, fromLink(second))).toBe(true);
	});

	it('the two hours are two people', () => {
		expect(sameBirth(first, second)).toBe(false);
		expect(sameBirth(savedFirst, second)).toBe(false);
		expect(sameBirth(savedSecond, fromLink(first))).toBe(false);
		const { people } = addPerson([], { name: 'Anna', me: false, form: first, signs });
		const both = addPerson(people, { name: 'Ben', me: false, form: second, signs }).people;
		expect(both.map((p) => p.name)).toEqual(['Anna', 'Ben']);
	});

	it('a wrong pick corrected by hand, as saved before, is the hour of the typed offset', () => {
		const corrected: BirthFormValue = { ...savedSecond, offsetOverrideMinutes: 120 };
		expect(sameBirth(corrected, fromLink(corrected))).toBe(true);
		expect(sameBirth(corrected, fromLink(first))).toBe(true);
		expect(sameBirth(corrected, fromLink(second))).toBe(false);
		expect(sameBirth({ ...savedSecond, offsetOverrideMinutes: 300 }, fromLink(second))).toBe(false);
	});

	it('an answer left over from another place does not make another birth', () =>
		expect(sameBirth({ ...ordinary, overlap: 'later' }, ordinary)).toBe(true));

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
