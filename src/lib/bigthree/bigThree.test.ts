import { beforeAll, describe, expect, it } from 'vitest';
import { initEphemeris } from '$lib/astro/ephemeris';
import { DEFAULT_SETTINGS } from '$lib/astro/types';
import type { BirthFormValue } from '$lib/form/types';
import { castBigThree, summarize, type BigThree } from './bigThree';

const lisbon = { id: null, label: 'Lisbon', lat: 38.72, lon: -9.14, tz: 'Europe/Lisbon' };
const form = (over: Partial<BirthFormValue> = {}): BirthFormValue => ({
	date: '1994-08-02', time: '14:30', place: lisbon, settings: { ...DEFAULT_SETTINGS }, ...over
});
function ok(f: BirthFormValue): BigThree {
	const r = castBigThree(f);
	if (r.kind !== 'ok') throw new Error(`not cast: ${r.kind}`);
	return r.bigThree;
}
const point = (b: BigThree, id: string) => b.points.find((p) => p.id === id)!;

beforeAll(async () => {
	await initEphemeris();
});

describe('castBigThree', () => {
	it('classifies a known birth', () => {
		const b = ok(form());
		expect(b.timeKnown).toBe(true);
		const sun = point(b, 'sun');
		expect(sun.western.signs).toEqual([4]);
		expect(sun.vedic.signs).toEqual([3]);
		expect(sun.shift).toBe('moves');
		const moon = point(b, 'moon');
		expect(moon.western.signs).toEqual([2]);
		expect(moon.vedic.signs).toEqual([1]);
		expect(moon.shift).toBe('moves');
		const asc = point(b, 'asc');
		expect(asc.western.signs).toEqual([7]);
		expect(asc.vedic.signs).toEqual([6]);
		expect(asc.shift).toBe('moves');
		expect(b.ayanamsa).toBeGreaterThan(23.7);
		expect(b.ayanamsa).toBeLessThan(23.9);
	});

	it('keeps a sign late in the Western sign', () => {
		// The Sun at about 27° Leo: still Leo in the Vedic chart.
		const sun = point(ok(form({ date: '1994-08-19' })), 'sun');
		expect(sun.western.signs).toEqual([4]);
		expect(sun.vedic.signs).toEqual([4]);
		expect(sun.shift).toBe('stays');
	});

	it('leaves the rising out without a time', () => {
		const b = ok(form({ time: null }));
		expect(b.timeKnown).toBe(false);
		expect(b.points.map((p) => p.id)).toEqual(['sun', 'moon']);
	});

	it('lists both signs when the Moon changes sign that day', () => {
		// The Moon changes sign every two and a half days or so: some day in any five does it.
		const days = ['2000-01-01', '2000-01-02', '2000-01-03', '2000-01-04', '2000-01-05'].map((date) => ok(form({ date, time: null })));
		const crossing = days.map((b) => point(b, 'moon')).find((m) => m.western.signs.length === 2);
		expect(crossing).toBeDefined();
		expect(crossing!.shift).toBe('depends');
		// In order of time: the sign it starts the day in, then the next one.
		expect((crossing!.western.signs[1] - crossing!.western.signs[0] + 12) % 12).toBe(1);
		// 2 January 2000 in Lisbon: the Vedic Moon starts the day in Libra and ends it in Scorpio.
		expect(point(ok(form({ date: '2000-01-02', time: null })), 'moon').vedic.signs).toEqual([6, 7]);
		const b = days.find((d) => point(d, 'moon') === crossing)!;
		const s = summarize(b);
		expect(s.depends).toContain('moon');
		expect(s.moved).not.toContain('moon');
		expect(s.stayed).not.toContain('moon');
	});

	it('computes a rising at polar latitudes', () => {
		const tromso = { id: null, label: 'Tromsø', lat: 69.65, lon: 18.96, tz: 'Europe/Oslo' };
		const asc = point(ok(form({ date: '1990-12-21', time: '10:00', place: tromso })), 'asc');
		expect(asc.western.signs).toHaveLength(1);
		expect(asc.vedic.signs).toHaveLength(1);
	});

	it('refuses an incomplete form', () => {
		expect(castBigThree(form({ place: null })).kind).toBe('incomplete');
	});

	it('names a bad time zone', () => {
		expect(castBigThree(form({ place: { ...lisbon, tz: 'Nowhere/Atlantis' } })).kind).toBe('timeZone');
	});
});

describe('summarize', () => {
	it('sorts the points into moved, stayed and depends', () => {
		expect(summarize(ok(form()))).toEqual({ moved: ['sun', 'moon', 'asc'], stayed: [], depends: [], timeKnown: true });
		expect(summarize(ok(form({ date: '1994-08-19' }))).stayed).toContain('sun');
	});
});
