import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '$lib/astro/types';
import { decodeShare, encodeShare, type ShareState } from './link';

const state: ShareState = {
	v: 1, date: '1992-06-03', time: '07:40', offsetMinutes: 60, offsetSet: false, tz: 'Europe/Lisbon', placeId: 2267057,
	placeLabel: 'Lisbon, Portugal', lat: 38.7167, lon: -9.1333, settings: DEFAULT_SETTINGS
};
const b64url = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');

describe('share links', () => {
	it('round-trips a state', () => expect(decodeShare(encodeShare(state))).toEqual(state));
	it('round-trips an unknown time and non-ASCII place', () => {
		const s = { ...state, time: null, placeLabel: 'São Paulo, Brazil' };
		expect(decodeShare(encodeShare(s))).toEqual(s);
	});
	it('is URL-safe', () => expect(encodeShare(state)).not.toMatch(/[+/=]/));
	it('rejects an empty fragment', () => expect(decodeShare('')).toBeNull());
	it('rejects garbage', () => expect(decodeShare('%%%')).toBeNull());
	it('rejects a truncated link', () => expect(decodeShare(encodeShare(state).slice(0, 20))).toBeNull());
	it('rejects an unknown version', () => expect(decodeShare(b64url({ ...state, v: 2 }))).toBeNull());
	it('rejects an impossible date', () => expect(decodeShare(b64url({ ...state, date: '1990-13-40' }))).toBeNull());
	it('rejects an out-of-range latitude', () => expect(decodeShare(b64url({ ...state, lat: 95 }))).toBeNull());
	it('rejects an unknown house system', () => expect(decodeShare(b64url({ ...state, settings: { ...DEFAULT_SETTINGS, houseSystem: 'x' } }))).toBeNull());
	it('accepts a leading #', () => expect(decodeShare('#' + encodeShare(state))).toEqual(state));
	it('rejects a fractional offset', () => expect(decodeShare(b64url({ ...state, offsetMinutes: 0.001 }))).toBeNull());
	it('rejects an unknown time zone', () => expect(decodeShare(b64url({ ...state, tz: 'Mars/Olympus' }))).toBeNull());
	it('keeps a manually set offset flag', () => expect(decodeShare(encodeShare({ ...state, offsetSet: true }))?.offsetSet).toBe(true));
	it('treats a missing offset flag as not set', () => {
		const { offsetSet: _, ...old } = state;
		expect(decodeShare(b64url(old))?.offsetSet).toBe(false);
	});
});
