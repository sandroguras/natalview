import { beforeAll, describe, expect, it } from 'vitest';
import { ASPECT_ANGLES, orbLimit, separation, SYNASTRY_ORBS } from './aspects';
import { pairFixture, type PairFixture } from './__fixtures__/pair';
import { findCrossAspects, SYNASTRY_BODIES } from './synastry';
import type { BodyId } from './types';

let f: PairFixture;
beforeAll(async () => {
	f = await pairFixture();
});

const lon = (c: PairFixture['pairA'], id: BodyId) => c.points.find((p) => p.id === id)!.lon;

describe('synastry orbs', () => {
	it('has the agreed table and keeps natal orbs', () => {
		expect(SYNASTRY_ORBS).toEqual({
			conjunction: [6, 5, 3], opposition: [6, 5, 3], trine: [5, 4, 3], square: [5, 4, 3], sextile: [4, 3, 2]
		});
		expect(orbLimit('sun', 'venus', 'trine', SYNASTRY_ORBS)).toBe(5);
		expect(orbLimit('venus', 'mars', 'trine', SYNASTRY_ORBS)).toBe(4);
		expect(orbLimit('moon', 'asc', 'sextile', SYNASTRY_ORBS)).toBe(2);
		expect(orbLimit('sun', 'venus', 'trine')).toBe(8);
	});
});

describe('findCrossAspects', () => {
	it('uses only the synastry bodies', () => {
		expect(SYNASTRY_BODIES).toEqual([
			'sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'node', 'asc', 'mc'
		]);
		const named = new Set(findCrossAspects(f.pairA, f.pairB).flatMap((x) => [x.a, x.b]));
		for (const id of ['lilith', 'chiron', 'fortune', 'vertex'] as BodyId[]) expect(named.has(id)).toBe(false);
	});

	it('never pairs two generational planets', () => {
		const gen = ['uranus', 'neptune', 'pluto'];
		for (const x of findCrossAspects(f.pairA, f.pairB)) expect(gen.includes(x.a) && gen.includes(x.b)).toBe(false);
	});

	it('matches an independent recomputation, sorted by orb', () => {
		const gen = ['uranus', 'neptune', 'pluto'];
		const lum = ['sun', 'moon'];
		const pts = ['node', 'asc', 'mc'];
		const expected: { a: string; b: string; type: string; orb: number }[] = [];
		for (const a of SYNASTRY_BODIES) {
			for (const b of SYNASTRY_BODIES) {
				if (gen.includes(a) && gen.includes(b)) continue;
				const d0 = Math.abs(lon(f.pairA, a) - lon(f.pairB, b)) % 360;
				const d = d0 > 180 ? 360 - d0 : d0;
				const col = pts.includes(a) || pts.includes(b) ? 2 : lum.includes(a) || lum.includes(b) ? 0 : 1;
				for (const [type, angle] of ASPECT_ANGLES) {
					const orb = Math.abs(d - angle);
					if (orb <= SYNASTRY_ORBS[type][col]) {
						expected.push({ a, b, type, orb });
						break;
					}
				}
			}
		}
		expected.sort((x, y) => x.orb - y.orb);
		const got = findCrossAspects(f.pairA, f.pairB);
		expect(got.length).toBe(expected.length);
		expect(got.length).toBeGreaterThan(0);
		got.forEach((g, i) => {
			expect([g.a, g.b, g.type]).toEqual([expected[i].a, expected[i].b, expected[i].type]);
			expect(Math.abs(g.orb - expected[i].orb)).toBeLessThan(1e-9);
		});
		expect(separation(0, 270)).toBe(90);
	});

	it('is sorted by orb ascending', () => {
		const orbs = findCrossAspects(f.pairA, f.pairB).map((x) => x.orb);
		expect(orbs).toEqual([...orbs].sort((x, y) => x - y));
	});

	it('flags the Moon as approximate when a time is unknown', () => {
		const r = findCrossAspects(f.pairA, f.pairBNoTime);
		expect(r.some((x) => x.b === 'asc' || x.b === 'mc')).toBe(false);
		for (const x of r) expect(x.approx).toBe(x.b === 'moon');
		const s = findCrossAspects(f.pairBNoTime, f.pairA);
		for (const x of s) expect(x.approx).toBe(x.a === 'moon');
	});
});
