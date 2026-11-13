import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { initEphemeris } from '$lib/astro/ephemeris';
import { noonJd, transitTestChart } from '$lib/astro/__fixtures__/transitChart';
import { SKY_MAX_DAY, SKY_MIN_DAY, SkyState } from './skyState.svelte';
import type { Chart } from '$lib/astro/types';

let chart: Chart;
const NOW = noonJd('2026-11-13');
/** Runs the deferred span calculation at once, so tests see it. */
const make = () => new SkyState(chart, () => NOW, (f) => f());
/** Turned on with the transits worked out, as the page does once the ring has built. */
const on = (s: SkyState) => {
	s.turnOn();
	s.loadSpans();
	return s;
};

beforeAll(async () => {
	await initEphemeris();
	chart = transitTestChart();
});
afterEach(() => vi.useRealTimers());

describe('SkyState', () => {
	it('starts off, on today, with nothing calculated', () => {
		const s = make();
		expect(s.on).toBe(false);
		expect(s.day).toBe(0);
		expect(s.spans).toBeNull();
		expect(s.active).toEqual([]);
	});

	it('leaves the transits for later, so the ring can build first', () => {
		const s = make();
		s.turnOn();
		expect(s.on).toBe(true);
		expect(s.sky).toHaveLength(10);
		expect(s.spans).toBeNull();
		let later: (() => void) | null = null;
		let wait = -1;
		const t = new SkyState(chart, () => NOW, (f, ms) => ((later = f), (wait = ms)));
		t.turnOn();
		t.loadSpans(1800);
		expect(wait).toBe(1800);
		expect(t.spans).toBeNull();
		later!();
		expect(t.spans).not.toBeNull();
	});

	it('tells the page when the transits are ready, once', async () => {
		const s = new SkyState(chart, () => NOW, (f) => setTimeout(f, 0));
		s.turnOn();
		const first = s.loadSpans();
		expect(s.spans).toBeNull();
		await first;
		expect(s.spans).not.toBeNull();
		const spans = s.spans;
		await s.loadSpans();
		expect(s.spans).toBe(spans);
	});

	it('calculates once the transits are loaded', () => {
		const s = on(make());
		expect(s.on).toBe(true);
		expect(s.jd).toBe(NOW);
		expect(s.sky).toHaveLength(10);
		expect(s.active.length).toBeGreaterThan(0);
		expect(s.timeline.length).toBeGreaterThan(0);
		expect(s.timeline.length).toBeLessThanOrEqual(7);
		for (const t of s.timeline) {
			expect(t.end).toBeGreaterThanOrEqual(s.jd);
			expect(t.start).toBeLessThanOrEqual(s.jd + 365);
		}
		expect(s.timeline.map((t) => t.start)).toEqual([...s.timeline.map((t) => t.start)].sort((a, b) => a - b));
	});

	it('keeps the day inside the slider’s range', () => {
		const s = make();
		s.setDay(9999);
		expect(s.day).toBe(SKY_MAX_DAY);
		s.step(1);
		expect(s.day).toBe(SKY_MAX_DAY);
		s.setDay(-9999);
		expect(s.day).toBe(SKY_MIN_DAY);
		s.today();
		expect(s.day).toBe(0);
		s.setDay(12.6);
		expect(s.day).toBe(13);
	});

	it('selects the strongest transit again when the day moves', () => {
		const s = on(make());
		s.pick = { from: 'timeline', index: 0 };
		expect(s.selected).toEqual({ transit: s.timeline[0].transit, natal: s.timeline[0].natal, type: s.timeline[0].type });
		s.setDay(30);
		expect(s.pick).toEqual({ from: 'list', index: 0 });
	});

	it('plays two days every 60 ms and stops at the end', () => {
		vi.useFakeTimers();
		const s = make();
		s.turnOn();
		s.togglePlay();
		expect(s.playing).toBe(true);
		vi.advanceTimersByTime(600);
		expect(s.day).toBe(20);
		s.setDay(SKY_MAX_DAY - 1);
		s.togglePlay();
		s.togglePlay();
		vi.advanceTimersByTime(120);
		expect(s.day).toBe(SKY_MAX_DAY);
		expect(s.playing).toBe(false);
	});

	it('stops playing when turned off, and keeps the day', () => {
		vi.useFakeTimers();
		const s = make();
		s.turnOn();
		s.togglePlay();
		vi.advanceTimersByTime(60);
		s.turnOff();
		expect(s.playing).toBe(false);
		expect(s.on).toBe(false);
		const day = s.day;
		vi.advanceTimersByTime(600);
		expect(s.day).toBe(day);
	});
});
