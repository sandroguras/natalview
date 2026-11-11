import { beforeAll, describe, expect, it } from 'vitest';
import { bodyPosition, initEphemeris } from '$lib/astro/ephemeris';
import { julianDayUT } from '$lib/astro/julian';
import { buildVedicChart } from './chart';
import { currentPeriod, DASHA_YEAR_DAYS, roundedLeft } from './dasha';
import { GRAHA_ORDER, type VedicChart } from './types';
import { vedicPayload, vedicRequest } from './vedicPayload';

// Invented moments and a made-up place: never anyone's birth data.
const LAT = 38.72;
const LON = -9.13;

let known: VedicChart;
let unknownMoonStays: VedicChart;
let unknownMoonMoves: VedicChart;

/** First UT midnight from 2000-01-01 where the Moon changes sign by the next one (or stays). */
function scan(changes: boolean): number {
	const moonSign = (jd: number) => Math.floor(bodyPosition(jd, 'moon', 'sidereal-lahiri').lon / 30);
	let start = julianDayUT(2000, 1, 1, 0);
	while ((moonSign(start) !== moonSign(start + 1)) !== changes) start += 1;
	return start;
}

const unknown = (start: number) => buildVedicChart({ jdUT: start + 0.5, lat: LAT, lon: LON, node: 'mean', day: { startJd: start, endJd: start + 1 } });

beforeAll(async () => {
	await initEphemeris();
	known = buildVedicChart({ jdUT: julianDayUT(1992, 6, 3, 14.5), lat: LAT, lon: LON, node: 'true', day: null });
	unknownMoonStays = unknown(scan(false));
	unknownMoonMoves = unknown(scan(true));
});

/** Every key of every object inside `v`. */
function keys(v: unknown): string[] {
	if (Array.isArray(v)) return v.flatMap(keys);
	if (v && typeof v === 'object') return Object.entries(v).flatMap(([k, x]) => [k, ...keys(x)]);
	return [];
}

describe('vedicPayload', () => {
	it('copies the chart: lagna, the nine grahas in order, node and houses', () => {
		const p = vedicPayload(known, known.birthJd + 30 * DASHA_YEAR_DAYS);
		expect(p.timeKnown).toBe(true);
		expect(p.houseBase).toBe('lagna');
		expect(p.node).toBe('true');
		expect(p.lagna).toBe(known.lagna!.lon);
		expect(p.grahas.map((g) => g.id)).toEqual(GRAHA_ORDER);
		const moon = known.grahas[1];
		expect(p.grahas[1]).toEqual({ id: 'moon', lon: moon.lon, retrograde: moon.retrograde, signs: moon.signs, nakshatras: moon.nakshatras });
		expect(p.grahas[1].signs).not.toBe(moon.signs);
		expect(p.grahas[1].nakshatras).not.toBe(moon.nakshatras);
	});

	it('gives the current period as two lords and rounded time left', () => {
		const now = known.birthJd + 30 * DASHA_YEAR_DAYS;
		const cur = currentPeriod(known.dasha!, now)!;
		expect(vedicPayload(known, now).dasha).toEqual({
			maha: cur.maha.lord,
			antar: cur.antar.lord,
			mahaYearsLeft: roundedLeft(cur.maha.endJd, now).years,
			antarMonthsLeft: roundedLeft(cur.antar.endJd, now).months
		});
	});

	/** A moment in `known`'s life when the running sub-period has `months` and a half left. */
	function monthsBeforeAnEnd(months: number): number {
		const monthDays = 365.25 / 12;
		for (const maha of known.dasha!) {
			for (const a of maha.antar) {
				const now = a.endJd - (months + 0.5) * monthDays;
				if (now >= a.startJd && now >= known.birthJd) return now;
			}
		}
		throw new Error(`no sub-period runs ${months} months`);
	}

	for (const months of [16, 30]) {
		it(`counts every month left in the sub-period, about ${months} of them`, () => {
			const now = monthsBeforeAnEnd(months);
			const antar = currentPeriod(known.dasha!, now)!.antar;
			// Days left over the length of an average month, rounded down; worked out here, not by the code under test.
			const expected = Math.floor((antar.endJd - now) / (365.25 / 12));
			expect(expected).toBe(months);
			expect(vedicPayload(known, now).dasha!.antarMonthsLeft).toBe(expected);
		});
	}

	it('has no period before birth or after the 120 years', () => {
		expect(vedicPayload(known, known.birthJd - 1).dasha).toBeNull();
		expect(vedicPayload(known, known.birthJd + 125 * DASHA_YEAR_DAYS).dasha).toBeNull();
	});

	it('has no lagna and no period without a birth time', () => {
		for (const c of [unknownMoonStays, unknownMoonMoves]) {
			const p = vedicPayload(c, c.birthJd + 30 * DASHA_YEAR_DAYS);
			expect(p.timeKnown).toBe(false);
			expect(p.lagna).toBeNull();
			expect(p.dasha).toBeNull();
		}
		expect(vedicPayload(unknownMoonStays, 0).houseBase).toBe('moon');
		expect(vedicPayload(unknownMoonMoves, 0).houseBase).toBeNull();
	});

	it('carries no date of any kind (privacy)', () => {
		for (const c of [known, unknownMoonStays, unknownMoonMoves]) {
			const req = vedicRequest(c, 'love', 'en', c.birthJd + 30 * DASHA_YEAR_DAYS);
			const json = JSON.stringify(req);
			expect(json).not.toMatch(/\d{4}-\d{2}-\d{2}/);
			expect(keys(req).filter((k) => /jd|date|start|end/i.test(k))).toEqual([]);
			// No Julian day either: every number is a longitude, an index or a small count.
			expect(json.match(/\d+(\.\d+)?/g)!.map(Number).every((n) => n < 360)).toBe(true);
		}
	});

	it('builds the request around the payload', () => {
		const now = known.birthJd + 30 * DASHA_YEAR_DAYS;
		expect(vedicRequest(known, 'work', 'ru', now)).toEqual({ mode: 'vedic', topic: 'work', locale: 'ru', chart: vedicPayload(known, now) });
	});
});
