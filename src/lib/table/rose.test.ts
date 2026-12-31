import { Body, HelioVector, MakeTime, RotateVector, Rotation_EQJ_ECT, SetDeltaTFunction } from 'astronomy-engine';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { MINUTE, SKY_FROM, SKY_UNTIL } from '$lib/astro/electionMinutes';
import type * as Ephemeris from '$lib/astro/ephemeris';
import { bodyPosition, deltaTSeconds, initEphemeris } from '$lib/astro/ephemeris';
import { ROSE_DAYS, roseData, rosePoint, type RosePlanet } from './rose';

/** Every moment the ephemeris is asked about. */
const sky = vi.hoisted(() => ({ asked: [] as number[] }));

vi.mock('$lib/astro/ephemeris', async (importOriginal) => {
	const original = await importOriginal<typeof Ephemeris>();
	return {
		...original,
		heliocentricState: (...args: Parameters<typeof original.heliocentricState>) => {
			sky.asked.push(args[0]);
			return original.heliocentricState(...args);
		}
	};
});

const J2000 = 2451545;
const START = 2456789.25;
type Vec = [number, number, number];

/** Astronomy Engine's body, the range of distances from the Sun in AU, and the mean days between close approaches. */
const FACTS: Record<RosePlanet, { ref: Body; near: number; far: number; synodic: number }> = {
	mercury: { ref: Body.Mercury, near: 0.305, far: 0.469, synodic: 115.88 },
	venus: { ref: Body.Venus, near: 0.716, far: 0.731, synodic: 583.92 },
	mars: { ref: Body.Mars, near: 1.37, far: 1.68, synodic: 779.94 },
	jupiter: { ref: Body.Jupiter, near: 4.9, far: 5.5, synodic: 398.88 },
	saturn: { ref: Body.Saturn, near: 8.9, far: 10.2, synodic: 378.09 },
	uranus: { ref: Body.Uranus, near: 18.1, far: 20.3, synodic: 369.66 },
	neptune: { ref: Body.Neptune, near: 29.6, far: 30.5, synodic: 367.49 },
	pluto: { ref: Body.Pluto, near: 29.4, far: 49.6, synodic: 366.73 }
};
const ROSE_PLANETS = Object.keys(FACTS) as RosePlanet[];

const between = (a: Vec, b: Vec) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

beforeAll(async () => {
	await initEphemeris();
	// One ΔT for both engines, as in crosscheck.ts. Astronomy Engine passes days since J2000 UT.
	SetDeltaTFunction((ut: number) => deltaTSeconds(ut + J2000));
});
beforeEach(() => {
	sky.asked = [];
});

/** Astronomy Engine's own place of a body around the Sun, without light-time, in the ecliptic of date. */
function reference(body: Body, jd: number): Vec {
	const time = MakeTime(jd - J2000);
	const { x, y, z } = RotateVector(Rotation_EQJ_ECT(time), HelioVector(body, time));
	return [x, y, z];
}

/** The closest approach within two days of a moment by Astronomy Engine, from distances half a day to either side. */
function referenceApproach(body: Body, near: number): number {
	const distance = (jd: number) => between(reference(body, jd), reference(Body.Earth, jd));
	const rate = (jd: number) => distance(jd + 0.5) - distance(jd - 0.5);
	let from = near - 2;
	let to = near + 2;
	expect(rate(from)).toBeLessThan(0);
	expect(rate(to)).toBeGreaterThan(0);
	while (to - from > MINUTE) {
		const mid = (from + to) / 2;
		if (rate(mid) < 0) from = mid;
		else to = mid;
	}
	return (from + to) / 2;
}

describe('rosePoint', () => {
	it.each(ROSE_PLANETS)('agrees with Astronomy Engine on %s and the Earth', (planet) => {
		for (const jd of [2415100.3, 2440400.8, START, 2470000.1]) {
			const { earth, body, au } = rosePoint(jd, planet);
			const refEarth = reference(Body.Earth, jd);
			const refBody = reference(FACTS[planet].ref, jd);
			expect(between(earth, refEarth)).toBeLessThan(1e-3);
			expect(between(body, refBody) / Math.hypot(...refBody)).toBeLessThan(1e-3);
			expect(Math.abs(au - between(refEarth, refBody)) / au).toBeLessThan(2e-3);
		}
	});

	it('covers the first moment of the sky and stops before the end', () => {
		expect(rosePoint(SKY_FROM, 'mars').jd).toBe(SKY_FROM);
		expect(rosePoint(SKY_UNTIL - MINUTE, 'pluto').au).toBeGreaterThan(28);
		for (const jd of [SKY_FROM - MINUTE, SKY_UNTIL]) expect(() => rosePoint(jd, 'mars')).toThrow(RangeError);
		for (const jd of [NaN, Infinity, -Infinity]) expect(() => rosePoint(jd, 'mars')).toThrow(TypeError);
	});
});

describe('roseData', () => {
	it.each(ROSE_PLANETS)('samples %s every two days on a real orbit', (planet) => {
		const { samples } = roseData(START, planet);
		const { near, far } = FACTS[planet];
		expect(samples).toHaveLength(1462);
		expect(samples[0]).toEqual(rosePoint(START, planet));
		expect(samples.at(-1)?.jd).toBe(START + 2922);
		expect(samples.every(({ jd }, k) => jd === START + 2 * k)).toBe(true);
		for (const { earth, body, au } of samples) {
			expect(au).toBeCloseTo(between(earth, body), 12);
			const fromSun = Math.hypot(...earth);
			expect(fromSun).toBeGreaterThan(0.982);
			expect(fromSun).toBeLessThan(1.018);
			// The Earth stays in the plane of the ecliptic, all but a hair.
			expect(Math.abs(earth[2])).toBeLessThan(2e-5);
			expect(Math.hypot(...body)).toBeGreaterThan(near);
			expect(Math.hypot(...body)).toBeLessThan(far);
		}
	});

	it.each(ROSE_PLANETS)('finds each closest approach of %s to the minute, one in each retrograde', (planet) => {
		const { samples, hits } = roseData(START, planet);
		const { synodic } = FACTS[planet];
		expect(Math.abs(hits.length - ROSE_DAYS / synodic)).toBeLessThan(1.5);

		hits.forEach((hit, k) => {
			expect(hit).toEqual(rosePoint(hit.jd, planet));
			expect(hit.jd).toBeGreaterThanOrEqual(START);
			expect(hit.jd).toBeLessThanOrEqual(START + ROSE_DAYS);
			if (k > 0) expect(hit.jd - hits[k - 1].jd).toBeGreaterThan(0.8 * synodic);
			for (const jd of [hit.jd - MINUTE, hit.jd + MINUTE])
				expect(rosePoint(jd, planet).au).toBeGreaterThan(hit.au);
			expect(bodyPosition(hit.jd, planet, 'tropical').speed).toBeLessThan(0);
		});

		// Every low point of the samples has its closest approach, and there are no others inside.
		const lows = samples.filter(
			({ au }, k) => k > 0 && k < samples.length - 1 && au < samples[k - 1].au && au <= samples[k + 1].au
		);
		for (const { jd } of lows) expect(hits.filter((hit) => Math.abs(hit.jd - jd) <= 2)).toHaveLength(1);
		const inner = hits.filter(({ jd }) => jd > START + 2 && jd < START + ROSE_DAYS - 2);
		for (const { jd } of inner) expect(lows.some((low) => Math.abs(low.jd - jd) <= 2)).toBe(true);
	});

	it.each(ROSE_PLANETS)('agrees with Astronomy Engine on when %s is closest', (planet) => {
		const { hits } = roseData(START, planet);
		expect(hits.length).toBeGreaterThan(0);
		// Astronomy Engine is good to about an arcminute, which moves so flat a minimum by more than a minute.
		for (const { jd } of hits) {
			expect(Math.abs(referenceApproach(FACTS[planet].ref, jd) - jd)).toBeLessThan(3 / 24);
		}
	});

	it('keeps a closest approach just inside either end and leaves out one just outside', () => {
		const { jd } = roseData(START, 'mars').hits[1];
		const hour = 1 / 24;
		const has = (start: number) => roseData(start, 'mars').hits.some((hit) => Math.abs(hit.jd - jd) < MINUTE);
		expect(has(jd - hour)).toBe(true);
		expect(has(jd + hour)).toBe(false);
		expect(has(jd - ROSE_DAYS + hour)).toBe(true);
		expect(has(jd - ROSE_DAYS - hour)).toBe(false);
	});

	it('works up to both ends of the sky without asking outside it', () => {
		const last = SKY_UNTIL - ROSE_DAYS - MINUTE;
		for (const planet of ROSE_PLANETS) {
			for (const start of [SKY_FROM, last]) {
				const { samples, hits } = roseData(start, planet);
				expect(samples).toHaveLength(1462);
				expect(hits.length).toBeGreaterThan(1);
			}
		}
		expect(sky.asked.length).toBeGreaterThan(0);
		expect(sky.asked.every((jd) => jd >= SKY_FROM && jd < SKY_UNTIL)).toBe(true);
	});

	it('refuses an interval that is not finite or not wholly inside the sky', () => {
		for (const start of [NaN, Infinity, -Infinity]) expect(() => roseData(start, 'venus')).toThrow(TypeError);
		for (const start of [SKY_FROM - MINUTE, SKY_UNTIL - ROSE_DAYS, SKY_UNTIL]) {
			expect(() => roseData(start, 'venus')).toThrow(RangeError);
		}
		expect(sky.asked).toEqual([]);
	});
});
