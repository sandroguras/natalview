import { beforeAll, describe, expect, it } from 'vitest';
import { bodyPosition, initEphemeris } from '$lib/astro/ephemeris';
import { julianDayUT } from '$lib/astro/julian';
import type { NodeType } from '$lib/astro/types';
import { buildVedicChart } from './chart';
import { currentPeriod } from './dasha';
import { nakshatraLord, nakshatraOf } from './nakshatra';
import { GRAHA_ORDER, type GrahaId, type VedicChart } from './types';

const LAT = 38.72;
const LON = -9.13;
const SID = 'sidereal-lahiri' as const;

beforeAll(async () => {
	await initEphemeris();
});

const known = (jd: number, node: NodeType = 'mean') => buildVedicChart({ jdUT: jd, lat: LAT, lon: LON, node, day: null });
const unknown = (noon: number, startJd: number, endJd: number) =>
	buildVedicChart({ jdUT: noon, lat: LAT, lon: LON, node: 'mean', day: { startJd, endJd } });
const graha = (c: VedicChart, id: GrahaId) => c.grahas.find((g) => g.id === id)!;
const moonSign = (jd: number) => Math.floor(bodyPosition(jd, 'moon', SID).lon / 30);

describe('buildVedicChart, known time', () => {
	const jd = julianDayUT(1992, 6, 3, 14.5);
	let c: VedicChart;
	beforeAll(() => {
		c = known(jd);
	});

	it('lists the nine grahas in order, Ketu opposite Rahu', () => {
		expect(c.timeKnown).toBe(true);
		expect(c.grahas.map((g) => g.id)).toEqual(GRAHA_ORDER);
		expect(graha(c, 'ketu').lon).toBeCloseTo((graha(c, 'rahu').lon + 180) % 360, 9);
	});

	it('puts each graha in its sidereal sign', () => {
		const bodies = { sun: 'sun', moon: 'moon', mars: 'mars', mercury: 'mercury', jupiter: 'jupiter', venus: 'venus', saturn: 'saturn' } as const;
		for (const [id, body] of Object.entries(bodies)) {
			expect(graha(c, id as GrahaId).signs[0]).toBe(Math.floor(bodyPosition(jd, body, SID).lon / 30));
		}
		expect(graha(c, 'rahu').signs[0]).toBe(Math.floor(bodyPosition(jd, 'mean-node', SID).lon / 30));
		for (const g of c.grahas) {
			expect(g.signs).toHaveLength(1);
			expect(g.nakshatras).toHaveLength(1);
			expect(g.pada).not.toBeNull();
			expect(g.navamsa).not.toBeNull();
		}
	});

	it('counts houses from the lagna', () => {
		expect(c.houseBase).toBe('lagna');
		expect(c.lagna!.id).toBe('lagna');
		expect(c.lagna!.house).toBe(1);
		expect(c.firstSign).toBe(c.lagna!.signs[0]);
		expect(c.navamsaLagna).toBe(c.lagna!.navamsa);
		for (const g of c.grahas) expect(g.house).toBe(((g.signs[0] - c.firstSign! + 12) % 12) + 1);
	});

	it('builds the dasha from the Moon', () => {
		const moon = graha(c, 'moon');
		expect(c.dasha).toHaveLength(9);
		expect(c.dasha![0].lord).toBe(nakshatraLord(moon.nakshatras[0]));
		expect(c.birthJd).toBe(jd);
		// The first period began before birth, so only the time beyond the 120 years is outside.
		expect(currentPeriod(c.dasha!, c.birthJd + 121 * 365.25)).toBeNull();
		expect(currentPeriod(c.dasha!, c.dasha![0].startJd - 1)).toBeNull();
		expect(currentPeriod(c.dasha!, c.birthJd)).not.toBeNull();
	});

	it('gives the mean node no retrograde flag', () => {
		expect(graha(c, 'rahu').retrograde).toBe(false);
		expect(graha(c, 'ketu').retrograde).toBe(false);
	});

	it('lets the true node follow its speed', () => {
		const t = known(jd, 'true');
		const speed = bodyPosition(jd, 'true-node', SID).speed;
		expect(graha(t, 'rahu').retrograde).toBe(speed < 0);
		expect(graha(t, 'ketu').retrograde).toBe(speed < 0);
	});

	it('is sidereal, 23 to 25 degrees behind the tropical Sun in 2000', () => {
		const j = julianDayUT(2000, 3, 1, 12);
		const diff = (bodyPosition(j, 'sun', 'tropical').lon - graha(known(j), 'sun').lon + 360) % 360;
		expect(diff).toBeGreaterThan(23);
		expect(diff).toBeLessThan(25);
	});
});

describe('buildVedicChart, unknown time', () => {
	/** First local-ish midnight (UT) from 2000-01-01 where the Moon changes sign by the next one, or stays. */
	const scan = (changes: boolean) => {
		let start = julianDayUT(2000, 1, 1, 0);
		while ((moonSign(start) !== moonSign(start + 1)) !== changes) start += 1;
		return start;
	};

	it('keeps both signs and no houses when the Moon changes sign', () => {
		const start = scan(true);
		const c = unknown(start + 0.5, start, start + 1);
		const moon = graha(c, 'moon');
		expect(moon.signs).toHaveLength(2);
		expect(moon.signs[0]).toBe(moonSign(start + 0.5));
		expect(c.timeKnown).toBe(false);
		expect(c.houseBase).toBeNull();
		expect(c.firstSign).toBeNull();
		expect(c.grahas.every((g) => g.house === null)).toBe(true);
		expect(moon.pada).toBeNull();
		expect(c.dasha).toBeNull();
		expect(c.lagna).toBeNull();
		expect(c.navamsaLagna).toBeNull();
		expect(c.grahas.every((g) => g.navamsa === null)).toBe(true);
	});

	it('counts houses from the Moon when it stays in one sign', () => {
		const start = scan(false);
		const c = unknown(start + 0.5, start, start + 1);
		const moon = graha(c, 'moon');
		expect(c.houseBase).toBe('moon');
		expect(c.firstSign).toBe(moon.signs[0]);
		expect(moon.house).toBe(1);
		expect(moon.nakshatras.length).toBeGreaterThanOrEqual(1);
		expect(moon.nakshatras.length).toBeLessThanOrEqual(3);
		for (let i = 1; i < moon.nakshatras.length; i++) {
			expect(moon.nakshatras[i]).toBe((moon.nakshatras[i - 1] + 1) % 27);
		}
	});

	it('lists three nakshatras for a day that spans two borders', () => {
		const t0 = julianDayUT(2000, 1, 1, 0);
		// Find the next Moon nakshatra border after t0 and start the day just before it.
		let jd = t0;
		const idx = (x: number) => nakshatraOf(bodyPosition(x, 'moon', SID).lon).index;
		while (idx(jd + 0.05) === idx(jd)) jd += 0.05;
		const start = jd - 0.02;
		const c = unknown(start + 0.65, start, start + 1.3);
		const n = graha(c, 'moon').nakshatras;
		expect(n).toHaveLength(3);
		expect(n[1]).toBe((n[0] + 1) % 27);
		expect(n[2]).toBe((n[1] + 1) % 27);
	});

	it('keeps the noon nakshatra when a graha turns around on a border during the day', () => {
		// An invented day (1969-06-10, midnight to midnight at UTC-2): Mercury starts and ends it in Rohini but
		// turns around in Krittika in between, just below 40 degrees.
		const start = julianDayUT(1969, 6, 10, 2);
		for (const node of ['mean', 'true'] as const) {
			const c = buildVedicChart({ jdUT: start + 0.5, lat: LAT, lon: LON, node, day: { startJd: start, endJd: start + 1 } });
			for (const g of c.grahas) expect(g.nakshatras, `${node} ${g.id}`).toContain(nakshatraOf(g.lon).index);
			const mercury = graha(c, 'mercury');
			expect(mercury.nakshatras).toEqual([3, 2]);
			expect(mercury.pada).toBeNull();
		}
	});

	it('leaves the aspects to the grahas that stay in one sign', () => {
		const start = scan(true);
		const c = unknown(start + 0.5, start, start + 1);
		expect(c.drishti.every((d) => d.from !== 'moon' && d.to !== 'moon')).toBe(true);
	});
});
