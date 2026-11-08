import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '$lib/astro/types';
import { encodeShort, parseShort, placeSlug, type ShortLink } from './short';

/** What a link without setting tokens means: tropical, Placidus, true node (fixed when links began). */
const BASE = { zodiac: 'tropical', houseSystem: 'placidus', node: 'true' } as const;
const lisbon: ShortLink = {
	date: '1992-06-03', time: '07:40',
	place: { kind: 'id', id: 2267057, slug: 'lisbon' },
	settings: { ...BASE }
};

describe('encodeShort', () => {
	it('writes date, time and place as a short readable fragment', () => expect(encodeShort(lisbon)).toBe('1992-06-03_0740_lisbon-2267057'));
	it('writes x for an unknown time', () => expect(encodeShort({ ...lisbon, time: null })).toBe('1992-06-03_x_lisbon-2267057'));
	it('writes coordinates and zone when there is no city', () => {
		expect(encodeShort({ ...lisbon, place: { kind: 'coords', lat: 38.7167, lon: -9.1333, tz: 'Europe/Lisbon' } })).toBe('1992-06-03_0740_38.7167,-9.1333,Europe/Lisbon');
	});
	it('adds only the settings that differ from the defaults', () => {
		expect(encodeShort({ ...lisbon, settings: { zodiac: 'sidereal-lahiri', houseSystem: 'koch', node: 'mean' } })).toBe('1992-06-03_0740_lisbon-2267057_sidereal_koch_mean-node');
	});
	it('marks the mean node, which is the default for new charts', () => {
		expect(DEFAULT_SETTINGS.node).toBe('mean');
		expect(encodeShort({ ...lisbon, settings: DEFAULT_SETTINGS })).toBe('1992-06-03_0740_lisbon-2267057_mean-node');
	});
	it('adds a hand-set UTC offset', () => {
		expect(encodeShort({ ...lisbon, offsetMinutes: 240 })).toBe('1992-06-03_0740_lisbon-2267057_utc+0400');
		expect(encodeShort({ ...lisbon, offsetMinutes: -330 })).toBe('1992-06-03_0740_lisbon-2267057_utc-0530');
	});
});

describe('parseShort', () => {
	it('reads a link without setting tokens as the true node, as it meant when it was shared', () => {
		expect(parseShort('1992-06-03_0740_lisbon-2267057')?.settings).toEqual(BASE);
	});
	const round = (l: ShortLink) => expect(parseShort(encodeShort(l))).toEqual(l);
	it('round-trips a city link', () => round(lisbon));
	it('round-trips an unknown time', () => round({ ...lisbon, time: null }));
	it('round-trips coordinates', () => round({ ...lisbon, place: { kind: 'coords', lat: -33.8688, lon: 151.2093, tz: 'Australia/Sydney' } }));
	it('round-trips settings and a hand-set offset', () => round({ ...lisbon, offsetMinutes: -330, settings: { zodiac: 'sidereal-lahiri', houseSystem: 'whole-sign', node: 'mean' } }));
	it('accepts a leading #', () => expect(parseShort('#1992-06-03_0740_lisbon-2267057')).toEqual(lisbon));
	it('accepts a multi-word slug', () => expect(parseShort('1992-06-03_0740_sao-paulo-3448439')?.place).toEqual({ kind: 'id', id: 3448439, slug: 'sao-paulo' }));

	for (const bad of ['', 'eyJ2IjoxLCJkYXRlIjoiMTk5Mi0wNi0wMyIs', '1990-13-40_0740_lisbon-1', '1992-06-03_2575_lisbon-1', '1992-06-03_0740', '1992-06-03_0740_lisbon', '1992-06-03_0740_95,10,UTC', '1992-06-03_0740_10,10,Mars/Olympus', '1992-06-03_0740_lisbon-2267057_wat', '1992-06-03_0740_lisbon-2267057_utc+9999', '##1992-06-03_0740_lisbon-2267057', '%231992-06-03_0740_lisbon-2267057', '1992-06-03_0740_lisbon-2267057#']) {
		it(`rejects ${JSON.stringify(bad)}`, () => expect(parseShort(bad)).toBeNull());
	}
});

describe('placeSlug', () => {
	it('takes the city from a label and folds it', () => expect(placeSlug('São Paulo, São Paulo, Brazil')).toBe('sao-paulo'));
	it('keeps non-Latin letters', () => expect(placeSlug('Москва, Russia')).toBe('москва'));
	it('falls back when nothing is left', () => expect(placeSlug('!!!')).toBe('place'));
});
