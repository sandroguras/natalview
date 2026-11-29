import { describe, expect, it } from 'vitest';
import { encodeShare, type ShareState } from '$lib/share/link';
import { pairFragment } from '$lib/share/short';
import { VEDIC_SETTINGS } from './castVedic';
import { readVedicHash, vedicFragment, vedicUrl } from './vedicLink';

/** An invented birth in an invented place (a city id that only needs the right shape). */
const share: ShareState = {
	v: 1, date: '1987-02-14', time: '05:25', offsetMinutes: 60, offsetSet: false, tz: 'Europe/Berlin',
	placeId: 1234567, placeLabel: 'Testburg, Germany', lat: 50.1, lon: 8.7, settings: VEDIC_SETTINGS('mean')
};

describe('readVedicHash', () => {
	it('is null for an empty hash', () => {
		expect(readVedicHash('')).toBeNull();
		expect(readVedicHash('#')).toBeNull();
	});
	it('is null for the Compatibility tab hash', () => expect(readVedicHash('#compatibility')).toBeNull());
	it('is null for a pair link', () => expect(readVedicHash('#' + pairFragment(share, { ...share, date: '1990-08-01' }))).toBeNull());
	it('is null for an old long link', () => expect(readVedicHash('#' + encodeShare(share))).toBeNull());
	it('is null for anything else', () => expect(readVedicHash('#zzz')).toBeNull());
	it('reads a single link and keeps its node', () => {
		const l = readVedicHash('#1987-02-14_0525_testburg-1234567_sidereal_koch_mean-node');
		expect(l?.settings.node).toBe('mean');
		expect(l?.date).toBe('1987-02-14');
	});
});

describe('vedicFragment', () => {
	it('leaves the zodiac and the houses out (the page always uses its own)', () => {
		const f = vedicFragment(share);
		expect(f).not.toContain('sidereal');
		expect(f).not.toContain('whole-sign');
		expect(f).toContain('mean-node');
	});
	it('names no node for the true node, the link base', () => {
		expect(vedicFragment({ ...share, settings: VEDIC_SETTINGS('true') })).toBe('1987-02-14_0525_testburg-1234567');
	});
	it('keeps a hand-set offset', () => expect(vedicFragment({ ...share, offsetSet: true, offsetMinutes: 120 })).toContain('utc+0200'));
	it('round-trips date, time and place', () => {
		const l = readVedicHash('#' + vedicFragment(share));
		expect(l?.date).toBe(share.date);
		expect(l?.time).toBe(share.time);
		expect(l?.place).toEqual({ kind: 'id', id: 1234567, slug: 'testburg' });
		expect(l?.settings.node).toBe('mean');
	});
	it('round-trips an unknown time and a place given by coordinates', () => {
		const l = readVedicHash('#' + vedicFragment({ ...share, time: null, placeId: null }));
		expect(l?.time).toBeNull();
		expect(l?.place).toEqual({ kind: 'coords', lat: 50.1, lon: 8.7, tz: 'Europe/Berlin' });
	});
});

describe('vedicUrl', () => {
	it('is always the English address', () => expect(vedicUrl('https://natalview.com', 'f')).toBe('https://natalview.com/vedic/?utm_source=share#f'));
});
