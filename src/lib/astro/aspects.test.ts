import { describe, expect, it } from 'vitest';
import { findAspects, orbLimit } from './aspects';
import type { BodyId, Point } from './types';

const p = (id: BodyId, lon: number, speed = 0): Point => ({ id, lon, speed, retrograde: speed < 0, sign: Math.floor(lon / 30) % 12, house: null });

describe('orbLimit', () => {
	it('gives luminaries the widest conjunction orb', () => expect(orbLimit('sun', 'mars', 'conjunction')).toBe(10));
	it('uses the planet column for two planets', () => expect(orbLimit('mars', 'venus', 'trine')).toBe(7));
	it('lets the point category win over a luminary', () => expect(orbLimit('sun', 'asc', 'conjunction')).toBe(5));
	it('uses 3° for a sextile with a point', () => expect(orbLimit('mars', 'node', 'sextile')).toBe(3));
});

describe('findAspects', () => {
	it('finds a conjunction across 0° Aries', () => {
		const [a] = findAspects([p('mars', 359), p('venus', 1)]);
		expect(a).toMatchObject({ a: 'venus', b: 'mars', type: 'conjunction' });
		expect(a.orb).toBeCloseTo(2, 9);
	});

	it('finds an exact opposition across 0° Aries', () => {
		const [a] = findAspects([p('mars', 355), p('venus', 175)]);
		expect(a).toMatchObject({ type: 'opposition' });
		expect(a.orb).toBeCloseTo(0, 9);
	});

	it('rejects a luminary conjunction beyond 10°', () => expect(findAspects([p('sun', 0), p('mars', 10.5)])).toEqual([]));
	it('rejects a point conjunction beyond 5°', () => expect(findAspects([p('mars', 0), p('node', 5.5)])).toEqual([]));
	it('applies the point orb to Sun–ASC', () => expect(findAspects([p('sun', 0), p('asc', 6)])).toEqual([]));

	it('marks an aspect applying when the orb shrinks', () => {
		const [a] = findAspects([p('sun', 0, 1), p('mars', 8, 0)]);
		expect(a).toMatchObject({ type: 'conjunction', applying: true });
	});

	it('marks an aspect separating when the orb grows', () => {
		const [a] = findAspects([p('sun', 8, 1), p('mars', 0, 0)]);
		expect(a.applying).toBe(false);
	});

	it('marks a tight aspect to the fast-turning ASC applying when the ASC is closing it', () => {
		// The ASC turns ~360°/day: a step of minutes would carry it past this 0.65° sextile.
		const [a] = findAspects([p('lilith', 68.76, 0.11), p('asc', 128.11, 360)]);
		expect(a).toMatchObject({ type: 'sextile', applying: true });
	});

	it('marks an opposition applying while the separation grows toward 180°', () => {
		const [a] = findAspects([p('sun', 2, -1), p('mars', 177, 0)]);
		expect(a).toMatchObject({ type: 'opposition', applying: true });
	});

	it('counts an exact aspect as separating', () => {
		const [a] = findAspects([p('sun', 10, 1), p('mars', 10, 0)]);
		expect(a.applying).toBe(false);
	});

	it('orders the pair by row order', () => {
		const [a] = findAspects([p('venus', 0), p('sun', 120)]);
		expect(a).toMatchObject({ a: 'sun', b: 'venus', type: 'trine' });
	});
});
