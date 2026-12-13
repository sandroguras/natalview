import { describe, expect, it } from 'vitest';
import { markOwnChart, takeOwnChart } from '$lib/form/draft';
import { markOwnPair, pairOrigin } from './ownPairs';
import { encodePair, LINK_BASE, type PairLink } from './short';

const memory = () => {
	const m = new Map<string, string>();
	return {
		getItem: (k: string) => m.get(k) ?? null,
		setItem: (k: string, v: string) => void m.set(k, v),
		removeItem: (k: string) => void m.delete(k)
	};
};
const settings = { ...LINK_BASE, node: 'mean' as const };
const two: PairLink = {
	a: { date: '1985-03-10', time: '09:15', place: { kind: 'id', id: 2267057, slug: 'lisbon' }, settings },
	b: { date: '1988-07-22', time: '18:40', place: { kind: 'id', id: 3081368, slug: 'wrocław' }, settings }
};
const mine = encodePair(two);
const theirs = encodePair({ a: two.b, b: two.a });
/** As the browser reports it: "wrocław" comes back percent-encoded. */
const address = (pair: string) => `#${encodeURI(pair)}`;

describe('whose pair the address holds', () => {
	it('a pair made in this tab stays the visitor’s own on every later load', () => {
		const s = memory();
		markOwnPair(mine, 'own', s);
		for (let load = 0; load < 3; load++) expect(pairOrigin(address(mine), s)).toBe('own');
	});

	it('a pair someone shared is shared, on every load', () => {
		const s = memory();
		for (let load = 0; load < 3; load++) expect(pairOrigin(address(theirs), s)).toBe('shared');
	});

	it('a shared pair opened after the visitor’s own is still shared, and the own one is still theirs on the way back', () => {
		const s = memory();
		markOwnPair(mine, 'own', s);
		expect(pairOrigin(address(theirs), s)).toBe('shared');
		expect(pairOrigin(address(theirs), s)).toBe('shared');
		expect(pairOrigin(address(mine), s)).toBe('own');
	});

	it('the pair from the map for two is theirs on landing and stays so, its one-use note used up', () => {
		const s = memory();
		markOwnChart(mine, s);
		expect(pairOrigin(address(mine), s)).toBe('own');
		expect(takeOwnChart(address(mine), s)).toBe(false);
		expect(pairOrigin(address(mine), s)).toBe('own');
	});

	it('a note for another chart does not make a shared pair the visitor’s, and is used up', () => {
		const s = memory();
		markOwnChart(mine, s);
		expect(pairOrigin(address(theirs), s)).toBe('shared');
		expect(pairOrigin(address(mine), s)).toBe('shared');
	});

	it('a second person added to a shared chart is told apart, so that chart stays a shared one', () => {
		const s = memory();
		markOwnPair(mine, 'added', s);
		expect(pairOrigin(address(mine), s)).toBe('added');
		expect(pairOrigin(address(mine), s)).toBe('added');
		// The same two people entered from scratch later: the latest counts.
		markOwnPair(mine, 'own', s);
		expect(pairOrigin(address(mine), s)).toBe('own');
	});

	it('remembers several pairs, the latest ones, each once', () => {
		const s = memory();
		const pair = (year: number) => encodePair({ ...two, b: { ...two.b, date: `${year}-07-22` } });
		for (let year = 1930; year < 1980; year++) {
			markOwnPair(pair(year), 'own', s);
			markOwnPair(pair(year), 'own', s);
		}
		expect(pairOrigin(address(pair(1930)), s)).toBe('shared');
		for (const year of [1965, 1978, 1979]) expect(pairOrigin(address(pair(year)), s)).toBe('own');
	});

	it('takes the pair for a shared one when storage is blocked, empty or broken', () => {
		const blocked = {
			getItem: () => {
				throw new Error('blocked');
			},
			setItem: () => {
				throw new Error('blocked');
			},
			removeItem: () => {
				throw new Error('blocked');
			}
		};
		expect(() => markOwnPair(mine, 'own', blocked)).not.toThrow();
		expect(pairOrigin(address(mine), blocked)).toBe('shared');
		for (const junk of ['{not json', '"text"', '[null, 1, ["x"]]', `[["${mine}", "other"]]`]) {
			const s = memory();
			s.setItem('natal-own-pairs', junk);
			expect(pairOrigin(address(mine), s)).toBe('shared');
			markOwnPair(mine, 'own', s);
			expect(pairOrigin(address(mine), s)).toBe('own');
		}
		expect(pairOrigin('', memory())).toBe('shared');
	});
});
