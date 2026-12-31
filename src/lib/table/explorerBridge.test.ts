import { describe, expect, it } from 'vitest';
import { julianDayUT } from '$lib/astro/julian';
import type { ChartSettings } from '$lib/astro/types';
import { decodeShare, encodeShare, type ShareState } from '$lib/share/link';
import { encodeShort, parseShort, shareFragment } from '$lib/share/short';
import { withoutTelegramParams } from '$lib/share/telegram';
import { resolveBirthTime } from '$lib/time/resolve';
import { explorerExit, explorerInit, parseCursor, toolHash, type Cursor } from './explorerBridge';

const settings: ChartSettings = {
	zodiac: 'tropical',
	houseSystem: 'koch',
	node: 'mean',
	advanced: { disabled: ['sextile'], orbs: { trine: 7.5 }, asteroids: ['ceres'] }
};
/** A made-up birth. */
const share: ShareState = {
	v: 1,
	date: '2000-01-01',
	time: '16:00',
	offsetMinutes: 0,
	offsetSet: false,
	tz: 'Europe/London',
	placeId: 2643743,
	placeLabel: 'London, United Kingdom',
	lookupName: 'London',
	lat: 51.5074,
	lon: -0.1278,
	settings
};
const labels = { dashboard: 'Dashboard', timing: 'Timing', explorer: 'Explorer' };
const minute = 2440587.5 + 29_000_000 / 1440;
const cursor: Cursor = { minute, planet: 'moon', key: 'a;b&c=d #é/1' };

function birthOf(s: ShareState): number {
	const r = resolveBirthTime({
		date: s.date,
		time: s.time,
		tz: s.tz,
		lon: s.lon,
		offsetOverrideMinutes: s.offsetSet ? s.offsetMinutes : undefined
	});
	if (r.status !== 'ok') throw new Error(r.status);
	return r.jdUT;
}

/** What the Explorer sends for a chart nobody changed. */
function message(s: ShareState = share) {
	const init = explorerInit(s, birthOf(s), false, { minute }, labels);
	return {
		type: 'nv-open',
		tool: 'timing',
		minute,
		chart: init.chart,
		birth: init.birth,
		houseSystem: init.houseSystem,
		sidereal: init.sidereal
	};
}

function edited(data: unknown, from: ShareState = share): ShareState | null {
	const exit = explorerExit(data, from, '#original');
	return exit && decodeShare(exit.fragment);
}

describe('the cursor in an address', () => {
	const short = parseShort(shareFragment(share))!;
	const fragments = {
		empty: '',
		long: `#${encodeShare(share)}`,
		short: `#${shareFragment(share)}`,
		unicode: '#2000-01-01_x_東京-1850147',
		escaped: `#${encodeURIComponent('2000-01-01_x_東京-1850147')}`,
		coordinates: `#${encodeShort({
			...short,
			place: { kind: 'coords', lat: -33.86, lon: 151.2, tz: 'Etc/GMT+5' },
			offsetMinutes: 240
		})}`,
		pair: `#${shareFragment(share)}~${shareFragment({ ...share, settings: { ...settings, advanced: undefined } })}`
	};

	it.each(Object.entries(fragments))('round-trips over a fragment: %s', (_, fragment) => {
		const hash = toolHash(fragment, cursor);
		expect(hash.startsWith('#')).toBe(true);
		expect(parseCursor(hash)).toEqual({ fragment, cursor });
		// The browser may escape a city's name, never the cursor.
		const url = new URL(`https://example.com/${hash}`);
		expect(parseCursor(url.hash)).toEqual({ fragment: fragment && new URL(fragment, url).hash, cursor });
		expect(url.search).toBe('');
	});
	it.each(Object.entries(fragments))('leaves a fragment without a cursor alone: %s', (_, fragment) => {
		expect(toolHash(fragment, {})).toBe(fragment);
		expect(parseCursor(fragment)).toEqual({ fragment, cursor: {} });
	});
	it('replaces an older cursor', () => {
		const hash = toolHash(toolHash(fragments.short, cursor), { planet: 'sun' });
		expect(parseCursor(hash)).toEqual({ fragment: fragments.short, cursor: { planet: 'sun' } });
	});
	it('keeps to the start of the minute, before 1970 too', () => {
		for (const start of [minute, 2440587.5 - 1_000_001 / 1440]) {
			expect(parseCursor(toolHash('', { minute: start + 40 / 86400 })).cursor.minute).toBe(start);
		}
	});
	it('drops the parts it cannot read and keeps the chart', () => {
		const bad = ';nv-minute=1e9;nv-planet=earth;nv-key=%E0%A4%A';
		expect(parseCursor(fragments.long + bad)).toEqual({ fragment: fragments.long, cursor: {} });
		expect(parseCursor('#x;nv-minute=9999999999;nv-planet=mars')).toEqual({
			fragment: '#x',
			cursor: { planet: 'mars' }
		});
	});
	it('does not write an invalid cursor', () => {
		const bad: Cursor[] = [
			{ minute: NaN },
			{ minute: 0 },
			{ key: '' },
			{ key: '\ud800' },
			{ key: 'x'.repeat(201) }
		];
		for (const c of bad) expect(toolHash(fragments.short, c)).toBe(fragments.short);
	});
	it("survives the removal of Telegram's parameters", () => {
		const hash = toolHash(fragments.short, cursor);
		expect(withoutTelegramParams(`${hash}&tgWebAppVersion=8.0`)).toBe(hash);
	});
});

describe('opening the Explorer', () => {
	it('sends the chart, its settings and the cursor', () => {
		expect(explorerInit(share, 2451545, true, cursor, labels)).toEqual({
			type: 'nv-init',
			chart: { bd: '2000-01-01', bt: '16:00', zone: 'Europe/London', lat: '51.5074', lng: '-0.1278' },
			birth: 2451545,
			sample: true,
			minute,
			houseSystem: 'K',
			sidereal: false,
			labels
		});
	});
	it('sends an empty time when it is unknown, and no minute without a cursor', () => {
		const init = explorerInit({ ...share, time: null }, 2451545, false, {}, labels);
		expect(init.chart.bt).toBe('');
		expect(init).not.toHaveProperty('minute');
	});
});

describe('leaving the Explorer', () => {
	it.each<[string, ShareState]>([
		['a known time', share],
		['an unknown time', { ...share, time: null }],
		['an offset set by hand', { ...share, offsetMinutes: 240, offsetSet: true }],
		[
			'Campanus and sidereal',
			{ ...share, settings: { ...settings, houseSystem: 'campanus', zodiac: 'sidereal-lahiri' } }
		]
	])('keeps the original fragment for an unchanged chart: %s', (_, s) => {
		for (const fragment of ['', '#original']) {
			expect(explorerExit(message(s), s, fragment)).toEqual({ tool: 'timing', fragment, cursor: { minute } });
		}
	});
	it('compares coordinates as numbers', () => {
		const data = message();
		const chart = { ...data.chart, lat: '51.50740', lng: '-.1278' };
		expect(explorerExit({ ...data, tool: 'dashboard', chart }, share, '#original')).toEqual({
			tool: 'dashboard',
			fragment: '#original',
			cursor: { minute }
		});
	});
	it('changes only the settings that were changed', () => {
		const handSet = { ...share, offsetMinutes: 240, offsetSet: true };
		expect(edited({ ...message(handSet), houseSystem: 'W', sidereal: true }, handSet)).toEqual({
			...handSet,
			settings: { ...settings, houseSystem: 'whole-sign', zodiac: 'sidereal-lahiri' }
		});
	});
	it('takes a new date and time in the same place, with its summer offset', () => {
		const next = { ...share, date: '2000-07-01', time: '09:30', offsetMinutes: 60 };
		expect(edited(message(next))).toEqual(next);
	});
	it('forgets the city when the coordinates or the zone change', () => {
		const { lookupName: _, ...rest } = share;
		const moved = { ...rest, lat: -33.86, lon: 151.2, tz: 'Australia/Sydney', offsetMinutes: 660, placeId: null };
		expect(edited(message(moved))).toEqual({ ...moved, placeLabel: '-33.8600, 151.2000' });
		const zone = { ...rest, tz: 'Europe/Paris', offsetMinutes: 60, placeId: null };
		expect(edited(message(zone))).toEqual({ ...zone, placeLabel: '51.5074, -0.1278' });
	});
	it('edits a chart without a birth time, and can clear the time', () => {
		const next = { ...share, date: '2000-07-01', time: null, offsetMinutes: 60 };
		expect(edited(message(next), { ...share, time: null })).toEqual(next);
		expect(edited(message(next))).toEqual(next);
	});

	describe('when the clocks change', () => {
		const first: ShareState = { ...share, date: '2001-10-28', time: '01:30', offsetMinutes: 60, offsetSet: true };
		const second: ShareState = { ...first, offsetMinutes: 0 };
		it('keeps the hour chosen from a repeated one', () => {
			expect(edited(message(first))).toEqual(first);
			expect(edited(message(second))).toEqual(second);
		});
		it('sees the other hour as an edit, though the form reads the same', () => {
			expect(explorerExit(message(first), first, '#original')?.fragment).toBe('#original');
			expect(edited(message(second), first)).toEqual(second);
		});
		it('refuses a moment that is neither hour', () => {
			expect(edited({ ...message(first), birth: birthOf(first) + 0.25 })).toBeNull();
		});
		it('refuses a time the clocks skipped', () => {
			const data = message();
			const chart = { ...data.chart, bd: '2001-03-25', bt: '01:30' };
			expect(edited({ ...data, chart, birth: julianDayUT(2001, 3, 25, 1.5) })).toBeNull();
		});
	});

	it('keeps the moment on screen when the site reads the zone differently', () => {
		const data = message();
		const chart = { ...data.chart, bt: '17:00' };
		const next = edited({ ...data, chart, birth: julianDayUT(2000, 1, 1, 15.5) });
		expect(next).toMatchObject({ time: '17:00', offsetMinutes: 90, offsetSet: true });
	});

	it('refuses messages that are not complete and valid', () => {
		const data = message();
		const bad: unknown[] = [
			null,
			undefined,
			'nv-open',
			[],
			{},
			{ ...data, type: 'nv-init' },
			{ ...data, tool: 'explorer' },
			{ ...data, minute: undefined },
			{ ...data, minute: Infinity },
			{ ...data, minute: String(minute) },
			{ ...data, birth: NaN },
			{ ...data, birth: null },
			{ ...data, birth: data.birth + 3 },
			{ ...data, houseSystem: 'koch' },
			{ ...data, houseSystem: undefined },
			{ ...data, sidereal: 'false' },
			{ ...data, chart: null }
		];
		for (const item of bad) expect(explorerExit(item, share, '#original')).toBeNull();
	});
	it.each([
		{ bd: '2001-02-30' },
		{ bd: '1899-12-31' },
		{ bd: '2399-01-01' },
		{ bd: 20000101 },
		{ bt: '24:00' },
		{ bt: '16:00:30' },
		{ bt: null },
		{ zone: 'Mars/Olympus' },
		{ zone: '' },
		{ lat: '' },
		{ lat: '', lng: '' },
		{ lat: '91' },
		{ lng: '-180.5' },
		{ lat: '0x10' },
		{ lat: 51.5074 }
	])('refuses a chart the site cannot open: %j', (change) => {
		const data = message();
		expect(explorerExit({ ...data, chart: { ...data.chart, ...change } }, share, '#original')).toBeNull();
	});
});
