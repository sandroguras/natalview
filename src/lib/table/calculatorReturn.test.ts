import { describe, expect, it, vi } from 'vitest';
import type { ShareState } from '$lib/share/link';
import { shareFragment } from '$lib/share/short';
import { crossesTools, explorerReturn, isPlainClick, startCalculatorTrip } from './calculatorReturn';
import { parseCursor } from './explorerBridge';
import type { ExplorerView } from './explorerView';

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
	lat: 51.5074,
	lon: -0.1278,
	settings: { zodiac: 'tropical', houseSystem: 'koch', node: 'mean' }
};
const minute = 2440587.5 + 29_000_000 / 1440;
/** Side, Venus, 90 days, light, without the birth planets. */
const explorerView: ExplorerView = {
	mode: 2,
	zoom: 1,
	yaw: 30,
	roll: 0,
	span: 90,
	selected: 3,
	showNatal: false,
	dark: false
};
const hrefOf = (s: ShareState) => `/ru/workspace/#${shareFragment(s)}`;
const back = (state: App.PageState, s: ShareState = share) => explorerReturn(hrefOf(s), state, s);

describe('the trip to the calculator and back to the Explorer', () => {
	it('keeps the minute and the view', () => {
		const state = { explorerView, ...startCalculatorTrip(share, minute) };
		const next = back(structuredClone(state));
		expect(next?.state).toEqual({ explorerView });
		expect(next?.href.startsWith('/ru/workspace/#')).toBe(true);
		expect(parseCursor(new URL(next!.href, 'https://example.com').hash)).toEqual({
			fragment: `#${shareFragment(share)}`,
			cursor: { minute }
		});
	});
	it('puts only a token in the history entry', () => {
		const state = startCalculatorTrip(share, minute);
		expect(Object.keys(state)).toEqual(['calculatorTrip']);
		expect(state.calculatorTrip).toMatch(/^[a-z0-9]+$/);
	});
	it('keeps them for a corrected birth time and other settings', () => {
		const state = { explorerView, ...startCalculatorTrip(share, minute) };
		const revised: ShareState = {
			...share,
			time: '17:25',
			lat: share.lat + 0.02,
			settings: { ...share.settings, houseSystem: 'placidus' }
		};
		const next = back(state, revised);
		expect(next?.state).toEqual({ explorerView });
		expect(parseCursor(next!.href.slice(next!.href.indexOf('#')))).toEqual({
			fragment: `#${shareFragment(revised)}`,
			cursor: { minute }
		});
	});
	it('matches a place without an id by its coordinates', () => {
		const typed: ShareState = { ...share, placeId: null };
		const state = startCalculatorTrip(typed, minute);
		expect(back(state, { ...typed, lat: typed.lat + 0.001 })).not.toBeNull();
		expect(back(state, { ...typed, lat: typed.lat + 1 })).toBeNull();
	});
	it('leaves another chart alone', () => {
		const state = { explorerView, ...startCalculatorTrip(share, minute) };
		expect(back(state, { ...share, date: '2001-01-01' })).toBeNull();
		expect(back(state, { ...share, placeId: 2988507, lat: 48.8534, lon: 2.3488 })).toBeNull();
	});
	it('ignores a visit without the token and an older trip', () => {
		const older = startCalculatorTrip(share, minute);
		expect(back({ explorerView })).toBeNull();
		startCalculatorTrip(share, minute + 1);
		expect(back(older)).toBeNull();
	});
	it('forgets the trip with the page', async () => {
		const state = startCalculatorTrip(share, minute);
		vi.resetModules();
		const reloaded = await import('./calculatorReturn');
		expect(reloaded.explorerReturn(hrefOf(share), state, share)).toBeNull();
	});
	it('drops a malformed view and an unknown minute, and still opens the chart', () => {
		const state = { explorerView: { ...explorerView, span: 2 }, ...startCalculatorTrip(share, undefined) };
		expect(back(state)).toEqual({ href: hrefOf(share), state: {} });
	});
});

describe('which events belong to the trip', () => {
	const click = { button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false };

	it('leaves modified clicks to the browser', () => {
		expect(isPlainClick(click)).toBe(true);
		const modified = [{ button: 1 }, { metaKey: true }, { ctrlKey: true }, { shiftKey: true }, { altKey: true }];
		for (const change of modified) expect(isPlainClick({ ...click, ...change })).toBe(false);
	});
	it('tells Back and Forward to a tool from a new chart in the address', () => {
		const at = (path: string) => `https://example.com${path}`;
		const crosses = (from: string, to: string) => crossesTools({ oldURL: at(from), newURL: at(to) });
		expect(crosses('/workspace/#a;nv-minute=1', '/#a')).toBe(true);
		expect(crosses('/ru/#a', '/ru/workspace/timing/#a;nv-minute=1')).toBe(true);
		expect(crosses('/', '/dashboard/#a')).toBe(true);
		expect(crosses('/#a', '/#b')).toBe(false);
		expect(crosses('/compatibility/#a~b', '/#workspace')).toBe(false);
	});
});
