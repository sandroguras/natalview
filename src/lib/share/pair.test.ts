import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '$lib/astro/types';
import { pairFixture } from '$lib/astro/__fixtures__/pair';
import { encodePair, pairFragment, parsePair, parseShort, type PairLink, type ShortLink } from './short';

const kyiv: ShortLink = {
	date: '1979-08-23', time: '14:30',
	place: { kind: 'id', id: 703448, slug: 'kyiv' },
	settings: { ...DEFAULT_SETTINGS }
};
const lisbon: ShortLink = {
	date: '1992-06-03', time: '07:40',
	place: { kind: 'id', id: 2267057, slug: 'lisbon' },
	settings: { ...DEFAULT_SETTINGS }
};
const pair = (a: ShortLink, b: ShortLink): PairLink => ({ a, b });
const BASE_FRAGMENT = '1979-08-23_1430_kyiv-703448_mean-node~1992-06-03_0740_lisbon-2267057';

describe('encodePair', () => {
	it('joins two short links with ~, settings only in A', () => {
		expect(encodePair(pair(kyiv, lisbon))).toBe(BASE_FRAGMENT);
	});

	it('strips B settings on encode', () => {
		const b = { ...lisbon, settings: { ...lisbon.settings, houseSystem: 'koch' as const } };
		expect(encodePair(pair(kyiv, b))).toBe(BASE_FRAGMENT);
	});

	it('keeps B hand-set offset', () => {
		const b = { ...lisbon, offsetMinutes: 60 };
		expect(encodePair(pair(kyiv, b))).toBe(`${BASE_FRAGMENT}_utc+0100`);
	});
});

describe('parsePair round trip', () => {
	const roundTrip = (p: PairLink) => {
		const parsed = parsePair(encodePair(p));
		expect(parsed).toEqual({ a: p.a, b: { ...p.b, settings: p.a.settings } });
	};
	it('city ids', () => roundTrip(pair(kyiv, lisbon)));
	it('B with unknown time', () => roundTrip(pair(kyiv, { ...lisbon, time: null })));
	it('B by coordinates and zone', () =>
		roundTrip(pair(kyiv, { ...lisbon, place: { kind: 'coords', lat: 38.7167, lon: -9.1333, tz: 'Europe/Lisbon' } })));
	it('B with a hand-set offset', () => roundTrip(pair(kyiv, { ...lisbon, offsetMinutes: 60 })));
	it('A with whole-sign', () =>
		roundTrip(pair(
			{ ...kyiv, settings: { ...kyiv.settings, houseSystem: 'whole-sign' } },
			{ ...lisbon, settings: { ...kyiv.settings, houseSystem: 'whole-sign' } }
		)));

	it('applies A settings to B', () => {
		const p = parsePair('1979-08-23_1430_kyiv-703448_sidereal_koch~1992-06-03_0740_lisbon-2267057');
		expect(p?.b.settings).toEqual({ zodiac: 'sidereal-lahiri', houseSystem: 'koch', node: 'true' });
		expect(p?.b.settings).toEqual(p?.a.settings);
	});

	it('accepts a leading #', () => {
		expect(parsePair('#' + BASE_FRAGMENT)).not.toBeNull();
	});
});

describe('parsePair rejects', () => {
	it.each([
		['a settings token in B', '1979-08-23_1430_kyiv-703448~1992-06-03_0740_lisbon-2267057_koch'],
		['sidereal in B', '1979-08-23_1430_kyiv-703448~1992-06-03_0740_lisbon-2267057_sidereal'],
		['mean-node in B', '1979-08-23_1430_kyiv-703448~1992-06-03_0740_lisbon-2267057_mean-node'],
		['two ~', `${BASE_FRAGMENT}~1992-06-03_0740_lisbon-2267057`],
		['an empty B', '1979-08-23_1430_kyiv-703448~'],
		['an empty A', '~1992-06-03_0740_lisbon-2267057'],
		['a broken A', 'nonsense~1992-06-03_0740_lisbon-2267057'],
		['a broken B', '1979-08-23_1430_kyiv-703448~nonsense'],
		['an encoded ~ twice', `${BASE_FRAGMENT}%7E1992-06-03_0740_lisbon-2267057`],
		['a # before B', '1979-08-23_1430_kyiv-703448~#1992-06-03_0740_lisbon-2267057'],
		['a # after A', '1979-08-23_1430_kyiv-703448#~1992-06-03_0740_lisbon-2267057'],
		['two leading #', `##${BASE_FRAGMENT}`],
		['an encoded # before B', '1979-08-23_1430_kyiv-703448~%231992-06-03_0740_lisbon-2267057'],
		['an encoded leading #', `%23${BASE_FRAGMENT}`]
	])('%s', (_n, f) => expect(parsePair(f)).toBeNull());
});

describe('single and pair links never read each other', () => {
	it('parsePair of a single link is null', () => {
		expect(parsePair('1992-06-03_0740_lisbon-2267057')).toBeNull();
	});
	it('parseShort refuses every pair fragment', () => {
		expect(parseShort(BASE_FRAGMENT)).toBeNull();
		expect(parseShort('#' + BASE_FRAGMENT)).toBeNull();
		expect(parseShort('1979-08-23_1430_kyiv-703448_mean-node%7E1992-06-03_0740_lisbon-2267057')).toBeNull();
		expect(parseShort(`${BASE_FRAGMENT}_utc+0100`)).toBeNull();
	});
});

describe('pairFragment', () => {
	it('builds the fragment from two share states', async () => {
		const f = await pairFixture();
		expect(pairFragment(f.shareA, f.shareB)).toBe(BASE_FRAGMENT);
	});
});
