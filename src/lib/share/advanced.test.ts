import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, type AdvancedSettings } from '$lib/astro/types';
import { decodeShare, encodeShare, type ShareState } from './link';
import { encodePair, encodeShort, parsePair, parseShort, type ShortLink } from './short';

const advanced: AdvancedSettings = {
	disabled: ['sextile'],
	orbs: { conjunction: 0, trine: 7.5, opposition: 15 },
	asteroids: ['ceres', 'vesta']
};
const NONE: AdvancedSettings = { disabled: [], orbs: {}, asteroids: [] };
const link: ShortLink = {
	date: '1992-06-03',
	time: '07:40',
	place: { kind: 'id', id: 2267057, slug: 'lisbon' },
	settings: { ...DEFAULT_SETTINGS, advanced }
};
const BASE = '1992-06-03_0740_lisbon-2267057';
const TOKENS = 'no-sextile_orb-conjunction-0_orb-trine-7.5_orb-opposition-15_ceres_vesta';

describe('advanced settings in short links', () => {
	it('writes them as readable tokens before the offset, and reads them back', () => {
		const withOffset = { ...link, offsetMinutes: 60 };
		expect(encodeShort(withOffset)).toBe(`${BASE}_mean-node_${TOKENS}_utc+0100`);
		expect(parseShort(encodeShort(withOffset))).toEqual(withOffset);
	});
	it('reads them after a zone with an underscore in its name', () => {
		const place = { kind: 'coords' as const, lat: 40.7, lon: -74, tz: 'America/New_York' };
		expect(parseShort(encodeShort({ ...link, place }))).toEqual({ ...link, place });
	});
	it('adds nothing when everything is standard', () => {
		expect(encodeShort({ ...link, settings: { ...DEFAULT_SETTINGS, advanced: NONE } })).toBe(`${BASE}_mean-node`);
		expect(parseShort(BASE)?.settings).not.toHaveProperty('advanced');
	});
	it.each([
		'orb-trine-15.5',
		'orb-trine-16',
		'orb-trine-1.2',
		'orb-trine-',
		'orb-quincunx-2',
		'no-quincunx',
		'eris',
		'ceres_ceres',
		'no-trine_no-trine',
		'orb-trine-2_orb-trine-3'
	])('refuses %s', (token) => expect(parseShort(`${BASE}_${token}`)).toBeNull());
});

describe('advanced settings in pair links', () => {
	it('ride in the first part and apply to both', () => {
		const pair = parsePair(encodePair({ a: link, b: link }));
		expect(encodePair({ a: link, b: link })).toBe(`${BASE}_mean-node_${TOKENS}~${BASE}`);
		expect(pair?.a.settings.advanced).toEqual(advanced);
		expect(pair?.b.settings.advanced).toEqual(advanced);
	});
	it('are refused in the second part', () => expect(parsePair(`${BASE}~${BASE}_ceres`)).toBeNull());
});

describe('advanced settings in long links', () => {
	const state: ShareState = {
		v: 1,
		date: '1992-06-03',
		time: '07:40',
		offsetMinutes: 60,
		offsetSet: false,
		tz: 'Europe/Lisbon',
		placeId: 2267057,
		placeLabel: 'Lisbon, Portugal',
		lat: 38.7167,
		lon: -9.1333,
		settings: link.settings
	};
	const raw = (value: unknown) =>
		Buffer.from(JSON.stringify({ ...state, settings: { ...DEFAULT_SETTINGS, advanced: value } })).toString(
			'base64url'
		);

	it('round-trip, and are left out when everything is standard', () => {
		expect(decodeShare(encodeShare(state))).toEqual(state);
		const standard = { ...state, settings: { ...DEFAULT_SETTINGS, advanced: NONE } };
		expect(decodeShare(encodeShare(standard))?.settings).toStrictEqual(DEFAULT_SETTINGS);
	});
	it('refuse a malformed value', () => {
		expect(decodeShare(raw({ ...advanced, orbs: { trine: 99 } }))).toBeNull();
		expect(decodeShare(raw(null))).toBeNull();
	});
});
