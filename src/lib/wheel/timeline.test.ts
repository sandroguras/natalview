import { describe, expect, it } from 'vitest';
import { afterglow, aspectWindow, easeInOutSine, pointWindow, TIMELINE, totalDuration } from './timeline';

describe('timeline', () => {
	it('starts the first planet at PLANETS_START', () => expect(pointWindow(0, false).start).toBe(2300));
	it('staggers planets by PLANET_GAP', () => expect(pointWindow(3, false).start).toBe(2300 + 3 * TIMELINE.PLANET_GAP));
	it('gives each planet a long, unhurried ride', () => expect(pointWindow(0, false).dur).toBeGreaterThanOrEqual(1200));
	it('lands the angles after the last planet', () => expect(pointWindow(15, true).start).toBeGreaterThan(pointWindow(14, false).start));
	it('keeps a full cast between 6 and 8.5 seconds', () => {
		const t = totalDuration(17, 20);
		expect(t).toBeGreaterThanOrEqual(6000);
		expect(t).toBeLessThanOrEqual(8500);
	});
	it('starts aspects after every planet has started', () => expect(aspectWindow(0, 20, 17).start).toBeGreaterThan(pointWindow(14, false).start));
	it('ends the last aspect before the total duration', () => {
		const w = aspectWindow(19, 20, 17);
		expect(w.start + w.dur).toBeLessThanOrEqual(totalDuration(17, 20));
	});
});

describe('afterglow', () => {
	const w = { start: 1000, dur: 500 };
	it('is dark before the line is finished', () => expect(afterglow(1200, w)).toBe(0));
	it('is brightest the moment the line is finished', () => expect(afterglow(1500, w)).toBe(1));
	it('cools down over AFTERGLOW ms', () => {
		expect(afterglow(1500 + TIMELINE.AFTERGLOW / 2, w)).toBeGreaterThan(0);
		expect(afterglow(1500 + TIMELINE.AFTERGLOW / 2, w)).toBeLessThan(1);
		expect(afterglow(1500 + TIMELINE.AFTERGLOW, w)).toBe(0);
	});
	it('is off once the animation is skipped', () => expect(afterglow(Infinity, w)).toBe(0));
});

describe('easeInOutSine', () => {
	it('starts and ends at rest', () => {
		expect(easeInOutSine(0)).toBe(0);
		expect(easeInOutSine(1)).toBeCloseTo(1, 12);
		expect(easeInOutSine(0.5)).toBeCloseTo(0.5, 12);
	});
});

describe('tableClock', () => {
	it('shows the first row shortly after the table comes into view', async () => {
		const { tableClock } = await import('./timeline');
		const first = pointWindow(0, false).start;
		expect(tableClock(0)).toBeLessThan(first);
		expect(tableClock(400)).toBeGreaterThanOrEqual(first);
	});
	it('stays finished once the animation was skipped', async () => {
		const { tableClock } = await import('./timeline');
		expect(tableClock(Infinity)).toBe(Infinity);
	});
});
