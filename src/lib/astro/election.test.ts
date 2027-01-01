import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { noonJd, transitTestChart } from './__fixtures__/transitChart';
import { searchElection } from './election';
import type { Condition, Planet, SearchControl, WindowJD } from './electionTypes';
import { bodyPosition, initEphemeris } from './ephemeris';
import type { Chart, Zodiac } from './types';

type FilterLocal = (
	chart: Chart,
	windows: readonly WindowJD[],
	conditions: readonly Condition[],
	control: SearchControl
) => Promise<WindowJD[]>;

const filterLocal = vi.hoisted(() => vi.fn<FilterLocal>());
vi.mock('./electionLocal', () => ({ filterLocal }));

beforeAll(async () => {
	await initEphemeris();
});
beforeEach(() => {
	filterLocal.mockReset();
	filterLocal.mockImplementation(async (_chart, windows) => [...windows]);
});

const SECOND = 1 / 86400;
const START = noonJd('2026-01-01');
const YEAR: WindowJD = { start: START, end: START + 365 };
const MONTH: WindowJD = { start: START, end: START + 30 };
const SUN_ABOVE: Condition = { kind: 'horizon', body: 'sun', above: true };
const WAXING: Condition = { kind: 'phase', waxing: true };

const mod = (x: number) => ((x % 360) + 360) % 360;
const search = (
	conditions: readonly Condition[],
	range = YEAR,
	chart = transitTestChart(),
	signal = new AbortController().signal,
	progress: (fraction: number) => void = () => {}
) => searchElection(chart, range, conditions, { signal, progress });

/** The sky conditions written out again, straight from their definitions. */
function holds(jd: number, c: Condition, zodiac: Zodiac): boolean {
	const at = (body: Planet) => bodyPosition(jd, body, zodiac);
	switch (c.kind) {
		case 'sign':
			return Math.floor(at(c.body).lon / 30) === c.sign;
		case 'aspect': {
			const d = mod(at(c.body).lon - at(c.other).lon);
			return Math.abs(Math.min(d, 360 - d) - c.angle) <= c.orb;
		}
		case 'phase':
			return mod(at('moon').lon - at('sun').lon) < 180 === c.waxing;
		case 'motion':
			return at(c.body).speed < 0 === c.retro;
		default:
			throw new Error('Not a sky condition');
	}
}

/** Compares windows with a dense scan, leaving out samples within two seconds of an edge. */
function expectScan(found: readonly WindowJD[], conditions: readonly Condition[], zodiac: Zodiac, step: number) {
	found.forEach((w, i) => {
		expect(w.end).toBeGreaterThan(w.start);
		expect(w.start).toBeGreaterThanOrEqual(i ? found[i - 1].end : YEAR.start);
		expect(w.end).toBeLessThanOrEqual(YEAR.end);
	});
	const wrong: number[] = [];
	for (let jd = YEAR.start + step / 3; jd < YEAR.end; jd += step) {
		if (found.some((w) => Math.min(Math.abs(jd - w.start), Math.abs(jd - w.end)) < 2 * SECOND)) continue;
		const inside = found.some((w) => jd > w.start && jd < w.end);
		if (inside !== conditions.every((c) => holds(jd, c, zodiac))) wrong.push(jd);
	}
	expect(wrong).toEqual([]);
}

describe('searchElection against a dense scan of a year', () => {
	const sets: { name: string; conditions: Condition[]; zodiac?: Zodiac }[] = [
		{ name: 'Moon sign', conditions: [{ kind: 'sign', body: 'moon', sign: 0 }] },
		{
			name: 'sidereal Moon sign',
			conditions: [{ kind: 'sign', body: 'moon', sign: 11 }],
			zodiac: 'sidereal-lahiri'
		},
		{ name: 'Mercury retrograde', conditions: [{ kind: 'motion', body: 'mercury', retro: true }] },
		{ name: 'waning Moon', conditions: [{ kind: 'phase', waxing: false }] },
		{
			name: 'Moon trine Venus',
			conditions: [{ kind: 'aspect', body: 'moon', other: 'venus', angle: 120, orb: 3 }]
		},
		{ name: 'Moon opposite Sun', conditions: [{ kind: 'aspect', body: 'moon', other: 'sun', angle: 180, orb: 1 }] },
		{
			name: 'Mercury conjunct Sun while direct',
			conditions: [
				{ kind: 'aspect', body: 'mercury', other: 'sun', angle: 0, orb: 8 },
				{ kind: 'motion', body: 'mercury', retro: false }
			]
		},
		{
			name: 'waxing Moon square Mercury while Mercury is direct',
			conditions: [
				WAXING,
				{ kind: 'aspect', body: 'moon', other: 'mercury', angle: 90, orb: 5 },
				{ kind: 'motion', body: 'mercury', retro: false }
			]
		}
	];
	for (const { name, conditions, zodiac = 'tropical' } of sets) {
		it(
			name,
			async () => {
				const found = await search(conditions, YEAR, transitTestChart(true, zodiac));
				expect(found.length).toBeGreaterThan(0);
				expectScan(found, conditions, zodiac, 0.05);
			},
			30_000
		);
	}
});

describe('edges', () => {
	it('puts a sign change within a second of the window edges', async () => {
		const taurus: Condition = { kind: 'sign', body: 'moon', sign: 1 };
		const inner = (await search([taurus])).filter((w) => w.start > YEAR.start && w.end < YEAR.end);
		expect(inner.length).toBeGreaterThan(10);
		for (const { start, end } of inner) {
			expect(
				[start - SECOND, start + SECOND, end - SECOND, end + SECOND].map((t) => holds(t, taurus, 'tropical'))
			).toEqual([false, true, true, false]);
		}
	});

	it('follows the zodiac of the chart', async () => {
		const aries: Condition = { kind: 'sign', body: 'sun', sign: 0 };
		const [tropical] = await search([aries]);
		const [sidereal] = await search([aries], YEAR, transitTestChart(true, 'sidereal-lahiri'));
		// The ayanamsha is about 24 degrees, and the Sun moves about one degree a day.
		expect(sidereal.start - tropical.start).toBeGreaterThan(23);
		expect(sidereal.start - tropical.start).toBeLessThan(26);
	});

	it('keeps the whole range when a condition never changes and nothing when it never holds', async () => {
		const retro = holds(START, { kind: 'motion', body: 'sun', retro: true }, 'tropical');
		expect(retro).toBe(false);
		expect(await search([{ kind: 'motion', body: 'sun', retro: false }])).toEqual([YEAR]);
		expect(await search([{ kind: 'motion', body: 'sun', retro: true }])).toEqual([]);
	});

	it('finds an overlap of five seconds', async () => {
		// An aspect whose orb closes five seconds after the Moon enters a sign.
		const gap = 5 * SECOND;
		const centres = [0, 60, 90, 120, 180, 240, 270, 300];
		let tried = 0;
		for (let sign = 0; sign < 12 && !tried; sign++) {
			const moon: Condition = { kind: 'sign', body: 'moon', sign };
			for (const { start: ingress } of await search([moon])) {
				if (ingress < YEAR.start + 1) continue;
				const close = ingress + gap;
				const apart = mod(
					bodyPosition(close, 'moon', 'tropical').lon - bodyPosition(close, 'sun', 'tropical').lon
				);
				const centre = centres.find((x) => apart - x >= 0.2 && apart - x <= 9);
				if (centre === undefined) continue;
				const angle = Math.min(centre, 360 - centre);
				const aspect: Condition = { kind: 'aspect', body: 'moon', other: 'sun', angle, orb: apart - centre };
				const around = { start: ingress - 0.4, end: ingress + 0.4 };
				for (const conditions of [
					[moon, aspect],
					// The phase runs last, inside the five-second window.
					[moon, aspect, { kind: 'phase', waxing: apart < 180 } satisfies Condition]
				]) {
					const found = await search(conditions, around);
					expect(found).toHaveLength(1);
					expect(Math.abs(found[0].start - ingress)).toBeLessThan(SECOND / 2);
					expect(Math.abs(found[0].end - close)).toBeLessThan(SECOND / 2);
				}
				tried++;
				break;
			}
		}
		expect(tried).toBe(1);
	});
});

describe('local conditions', () => {
	it('passes only the local conditions on, with the windows left by the others', async () => {
		const house: Condition = { kind: 'house', body: 'moon', house: 10 };
		const chart = transitTestChart();
		const expected = await search([WAXING], MONTH, chart);
		expect(filterLocal).not.toHaveBeenCalled();

		const result = [{ start: START + 1, end: START + 2 }];
		filterLocal.mockResolvedValue(result);
		expect(await search([SUN_ABOVE, WAXING, house], MONTH, chart)).toEqual(result);
		expect(filterLocal).toHaveBeenCalledTimes(1);
		const [givenChart, windows, conditions] = filterLocal.mock.calls[0];
		expect(givenChart).toBe(chart);
		expect(windows).toEqual(expected);
		expect(conditions).toEqual([SUN_ABOVE, house]);
	});

	it('passes the whole range when every condition is local', async () => {
		expect(await search([SUN_ABOVE], MONTH)).toEqual([MONTH]);
		expect(filterLocal.mock.calls[0][1]).toEqual([MONTH]);
	});

	it('is skipped when no window is left', async () => {
		expect(await search([{ kind: 'motion', body: 'sun', retro: true }, SUN_ABOVE], MONTH)).toEqual([]);
		expect(filterLocal).not.toHaveBeenCalled();
	});
});

describe('progress', () => {
	it('rises from 0 to 1 and gives the local part its share', async () => {
		const seen: number[] = [];
		let before = NaN;
		filterLocal.mockImplementation(async (_chart, windows, _conditions, { progress }) => {
			for (const fraction of [0, 0.5, 1]) {
				progress(fraction);
				if (fraction === 0.5) before = seen[seen.length - 1];
			}
			return [...windows];
		});
		await search([WAXING, SUN_ABOVE], YEAR, transitTestChart(), undefined, (p) => seen.push(p));
		expect(before).toBeCloseTo(0.75, 9);
		expect(seen[0]).toBe(0);
		expect(seen[seen.length - 1]).toBe(1);
		seen.forEach((p, i) => expect(p).toBeGreaterThanOrEqual(i ? seen[i - 1] : 0));
	});
});

describe('cancellation', () => {
	const reason = new Error('replaced by a newer search');

	it('rejects with the reason when already aborted', async () => {
		await expect(search([WAXING], YEAR, transitTestChart(), AbortSignal.abort(reason))).rejects.toBe(reason);
	});

	it('rejects when aborted right after the call', async () => {
		const controller = new AbortController();
		const pending = search([WAXING], MONTH, transitTestChart(), controller.signal);
		controller.abort(reason);
		await expect(pending).rejects.toBe(reason);
	});

	it('rejects when aborted from a progress report, even the last one', async () => {
		for (const at of [0, 1]) {
			const controller = new AbortController();
			const progress = (fraction: number) => {
				if (fraction >= at) controller.abort(reason);
			};
			await expect(search([WAXING], MONTH, transitTestChart(), controller.signal, progress)).rejects.toBe(reason);
		}
	});

	it('rejects when aborted in the middle of the search', async () => {
		// Every look at the clock is 20 ms later, so the search pauses after each step.
		let now = 0;
		const clock = vi.spyOn(Date, 'now').mockImplementation(() => (now += 20));
		try {
			const controller = new AbortController();
			const seen: number[] = [];
			const progress = (fraction: number) => {
				seen.push(fraction);
				if (fraction > 0) controller.abort(reason);
			};
			await expect(search([WAXING], MONTH, transitTestChart(), controller.signal, progress)).rejects.toBe(reason);
			// Stopped at the first report past 0, well before the end. A split cell can report 0 more than once.
			expect(seen.filter((p) => p > 0)).toHaveLength(1);
			expect(seen[seen.length - 1]).toBeLessThan(1);
		} finally {
			clock.mockRestore();
		}
	});

	it('rejects when aborted during the local part', async () => {
		const controller = new AbortController();
		filterLocal.mockImplementation(async (_chart, windows) => {
			controller.abort(reason);
			return [...windows];
		});
		await expect(search([SUN_ABOVE], MONTH, transitTestChart(), controller.signal)).rejects.toBe(reason);
	});
});

describe('invalid input', () => {
	const sun = { kind: 'sign', body: 'sun', sign: 0 };
	const aspect = { kind: 'aspect', body: 'sun', other: 'moon', angle: 90, orb: 1 };
	const invalid: unknown[] = [
		null,
		[],
		[...Array<unknown>(8).fill(sun), SUN_ABOVE],
		[null],
		[{ kind: 'other', body: 'sun' }],
		[{ ...sun, body: 'chiron' }],
		[{ ...sun, sign: 12 }],
		[{ ...sun, sign: 1.5 }],
		[{ ...aspect, other: 'sun' }],
		[{ ...aspect, other: 'node' }],
		[{ ...aspect, angle: 45 }],
		[{ ...aspect, orb: 0.05 }],
		[{ ...aspect, orb: 11 }],
		[{ ...aspect, orb: NaN }],
		[{ kind: 'phase' }],
		[{ kind: 'motion', body: 'mercury', retro: 1 }],
		[{ kind: 'horizon', body: 'sun' }],
		[{ kind: 'house', body: 'sun', house: 0 }],
		[{ kind: 'house', body: 'sun', house: 13 }]
	];

	it('rejects malformed conditions', async () => {
		for (const conditions of invalid)
			await expect(search(conditions as Condition[], MONTH), JSON.stringify(conditions)).rejects.toThrow(
				TypeError
			);
		expect(filterLocal).not.toHaveBeenCalled();
	});

	it('rejects an empty, reversed or endless range and one over 365 days', async () => {
		for (const [start, end] of [
			[START, START],
			[START + 1, START],
			[NaN, START],
			[START, Infinity]
		])
			await expect(search([WAXING], { start, end })).rejects.toThrow(TypeError);
		await expect(search([WAXING], { start: START, end: START + 365.01 })).rejects.toThrow(RangeError);
	});
});
