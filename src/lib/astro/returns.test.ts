import { beforeAll, describe, expect, it } from 'vitest';
import { noonJd, transitTestChart } from './__fixtures__/transitChart';
import { buildChart } from './chart';
import { bodyPosition, initEphemeris } from './ephemeris';
import { findReturns, RETURN_BODIES, type ReturnBody, type ReturnPass } from './returns';
import { DEFAULT_SETTINGS, type Chart, type Zodiac } from './types';

beforeAll(async () => {
	await initEphemeris();
});

const ANCHOR = noonJd('2026-11-13');
const LAST_JD = noonJd('2399-12-31');

const signed = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;
const natalLon = (chart: Chart, body: ReturnBody) => chart.points.find((p) => p.id === body)!.lon;
const gapAt = (chart: Chart, body: ReturnBody, jd: number) =>
	signed(bodyPosition(jd, body, chart.input.settings.zodiac).lon - natalLon(chart, body));
const search = (chart: Chart, body: ReturnBody, anchor = ANCHOR) =>
	findReturns(chart, body, anchor, new AbortController().signal);

/** The invented test chart with one planet moved to a chosen longitude. */
function chartWith(body: ReturnBody, lon: number): Chart {
	const chart = transitTestChart();
	return { ...chart, points: chart.points.map((p) => (p.id === body ? { ...p, lon } : p)) };
}

/** An independent dense scan: every crossing of the birth degree, to within one step. */
function scan(chart: Chart, body: ReturnBody, from: number, to: number, step: number): ReturnPass[] {
	const out: ReturnPass[] = [];
	let before = gapAt(chart, body, from);
	for (let jd = from + step; jd <= to; jd += step) {
		const after = gapAt(chart, body, jd);
		if (before >= 0 !== after >= 0 && Math.abs(after - before) < 180) out.push({ jd, retrograde: before >= 0 });
		before = after;
	}
	return out;
}

/** The first station after a moment where the planet turns retrograde (or direct). */
function stationAfter(body: ReturnBody, from: number, turnsRetrograde: boolean): { jd: number; lon: number } {
	const retrograde = (jd: number) => bodyPosition(jd, body, 'tropical').speed < 0;
	let a = from;
	while (retrograde(a) === turnsRetrograde || retrograde(a + 1) !== turnsRetrograde) a++;
	let b = a + 1;
	for (let i = 0; i < 40; i++) {
		const mid = (a + b) / 2;
		if (retrograde(mid) === turnsRetrograde) b = mid;
		else a = mid;
	}
	return { jd: b, lon: bodyPosition(b, body, 'tropical').lon };
}

const saturnLoop = () => {
	const turn = stationAfter('saturn', noonJd('2026-05-01'), true);
	const end = stationAfter('saturn', turn.jd + 1, false);
	return { turn, end };
};
/** The passes of the 2026 Saturn loop, among all the passes found. */
const inLoop = (passes: ReturnPass[]) =>
	passes.filter((p) => p.jd > noonJd('2026-01-01') && p.jd < noonJd('2027-12-31'));

describe('findReturns against a dense scan', () => {
	// Days looked at beyond the first and last pass: more than a loop's gaps, less than the wait for the next cluster.
	const MARGIN: Record<ReturnBody, number> = {
		sun: 100,
		moon: 10,
		mercury: 150,
		venus: 200,
		mars: 350,
		jupiter: 500,
		saturn: 500
	};

	for (const zodiac of ['tropical', 'sidereal-lahiri'] satisfies Zodiac[]) {
		for (const body of RETURN_BODIES) {
			it(`finds every ${zodiac} pass of ${body} on both sides of the anchor`, async () => {
				const chart = transitTestChart(true, zodiac);
				const passes = await search(chart, body);
				expect(passes.some((p) => p.jd <= ANCHOR)).toBe(true);
				expect(passes.some((p) => p.jd > ANCHOR)).toBe(true);
				for (const p of passes) expect(Math.abs(gapAt(chart, body, p.jd))).toBeLessThan(0.001);

				const step = body === 'moon' ? 0.25 : 1;
				const from = Math.max(chart.input.jdUT + 1, passes[0].jd - MARGIN[body]);
				const expected = scan(chart, body, from, passes[passes.length - 1].jd + MARGIN[body], step);
				expect(passes.map((p) => p.retrograde)).toEqual(expected.map((p) => p.retrograde));
				passes.forEach((p, i) => expect(Math.abs(p.jd - expected[i].jd)).toBeLessThanOrEqual(step));
			}, 20_000);
		}
	}
});

describe('single and triple passes', () => {
	it('gives the Sun one return a year', async () => {
		const passes = await search(transitTestChart(), 'sun');
		expect(passes).toHaveLength(2);
		expect(passes.every((p) => !p.retrograde)).toBe(true);
		expect(Math.abs(passes[1].jd - passes[0].jd - 365.24)).toBeLessThan(0.05);
	});

	it('finds the three Saturn passes already pinned in the transit tests', async () => {
		const chart = chartWith('saturn', transitTestChart().points.find((p) => p.id === 'venus')!.lon);
		const loop = inLoop(await search(chart, 'saturn'));
		expect(loop.map((p) => p.retrograde)).toEqual([false, true, false]);
		['2026-05-16', '2026-10-10', '2027-02-07'].forEach((d, i) =>
			expect(Math.abs(loop[i].jd - noonJd(d))).toBeLessThanOrEqual(1)
		);
	});

	it('keeps the loop whole for an anchor before, inside and after it, without duplicates', async () => {
		const { turn, end } = saturnLoop();
		const chart = chartWith('saturn', (turn.lon + end.lon) / 2);
		const anchors = [turn.jd - 300, turn.jd, (turn.jd + end.jd) / 2, end.jd, end.jd + 300];
		const loops: ReturnPass[][] = [];
		for (const anchor of anchors) {
			const passes = await search(chart, 'saturn', anchor);
			for (let i = 1; i < passes.length; i++) expect(passes[i].jd).toBeGreaterThan(passes[i - 1].jd);
			loops.push(inLoop(passes));
		}
		expect(loops[0].map((p) => p.retrograde)).toEqual([false, true, false]);
		for (const loop of loops) expect(loop).toEqual(loops[0]);
	});

	it('counts a return at the anchor itself once', async () => {
		const chart = transitTestChart();
		const passes = await search(chart, 'moon');
		expect(await search(chart, 'moon', passes[0].jd)).toEqual(passes);
	});
});

describe('near a station', () => {
	it('separates two close passes just inside the station from none just outside', async () => {
		const { turn, end } = saturnLoop();
		const inside = inLoop(await search(chartWith('saturn', turn.lon - 1e-5), 'saturn'));
		expect(inside.map((p) => p.retrograde)).toEqual([false, true, false]);
		expect(inside[0].jd).toBeLessThan(turn.jd);
		expect(inside[1].jd).toBeGreaterThan(turn.jd);
		expect(inside[1].jd - inside[0].jd).toBeLessThan(1);

		const outside = inLoop(await search(chartWith('saturn', turn.lon + 1e-5), 'saturn'));
		expect(outside.map((p) => p.retrograde)).toEqual([false]);
		expect(outside[0].jd).toBeGreaterThan(end.jd);
	});

	it('does the same where the planet turns direct', async () => {
		const { turn, end } = saturnLoop();
		const inside = inLoop(await search(chartWith('saturn', end.lon + 1e-5), 'saturn'));
		expect(inside.map((p) => p.retrograde)).toEqual([false, true, false]);
		expect(inside[2].jd - inside[1].jd).toBeLessThan(1);

		const outside = inLoop(await search(chartWith('saturn', end.lon - 1e-5), 'saturn'));
		expect(outside.map((p) => p.retrograde)).toEqual([false]);
		expect(outside[0].jd).toBeLessThan(turn.jd);
	});
});

describe('across 0° Aries', () => {
	it('finds returns to degrees on either side of the wrap', async () => {
		for (const body of ['sun', 'moon', 'mercury'] satisfies ReturnBody[]) {
			for (const lon of [0, 0.0001, 359.9999]) {
				const chart = chartWith(body, lon);
				const passes = await search(chart, body);
				expect(passes.length).toBeGreaterThanOrEqual(2);
				for (const p of passes) expect(Math.abs(gapAt(chart, body, p.jd))).toBeLessThan(0.001);
			}
		}
	});

	it('finds the three Saturn passes over 0° Aries in 2025 and 2026', async () => {
		const passes = await search(chartWith('saturn', 0), 'saturn', noonJd('2025-10-01'));
		expect(passes.slice(0, 3).map((p) => p.retrograde)).toEqual([false, true, false]);
		['2025-05-25', '2025-09-01', '2026-02-14'].forEach((d, i) =>
			expect(Math.abs(passes[i].jd - noonJd(d))).toBeLessThanOrEqual(1)
		);
	});
});

describe('zodiac', () => {
	it('puts a sidereal Sun return later than the tropical one by the precession since birth', async () => {
		const [tropical] = await search(transitTestChart(), 'sun');
		const [sidereal] = await search(transitTestChart(true, 'sidereal-lahiri'), 'sun');
		// About 50 arcseconds a year over 32 years.
		expect(sidereal.jd - tropical.jd).toBeGreaterThan(0.4);
		expect(sidereal.jd - tropical.jd).toBeLessThan(0.5);
	});
});

describe('birth and range', () => {
	it('starts with the first return after birth for an anchor at or before birth', async () => {
		const chart = transitTestChart();
		const birth = chart.input.jdUT;
		for (const body of RETURN_BODIES) {
			const passes = await search(chart, body, birth);
			expect(passes.length).toBeGreaterThan(0);
			for (const p of passes) expect(p.jd).toBeGreaterThan(birth + 1 / 1440);
			expect(await search(chart, body, birth - 5000)).toEqual(passes);
		}
		const [moon] = await search(chart, 'moon', birth);
		expect(Math.abs(moon.jd - birth - 27.3)).toBeLessThan(1);
	});

	it('leaves out the passes of a natal loop before birth and keeps the one after', async () => {
		const birth = noonJd('2026-10-10');
		const chart = buildChart({ jdUT: birth, lat: 52.52, lon: 13.405, timeKnown: true, settings: DEFAULT_SETTINGS });
		const passes = await search(chart, 'saturn', birth);
		expect(passes.map((p) => p.retrograde)).toEqual([false]);
		expect(passes[0].jd).toBeGreaterThan(birth + 60);
		expect(passes[0].jd).toBeLessThan(birth + 200);
	});

	it('stays inside the ephemeris range for a far anchor', async () => {
		const passes = await search(transitTestChart(), 'moon', 1e9);
		expect(passes).toHaveLength(1);
		expect(passes[0].jd).toBeLessThanOrEqual(LAST_JD);
		expect(LAST_JD - passes[0].jd).toBeLessThan(30);
	});

	it('rejects an anchor that is not a date and a birth outside the range', async () => {
		const chart = transitTestChart();
		for (const bad of [NaN, Infinity, -Infinity])
			await expect(search(chart, 'sun', bad)).rejects.toThrow(RangeError);
		const early = { ...chart, input: { ...chart.input, jdUT: noonJd('1700-01-01') } };
		await expect(search(early, 'sun')).rejects.toThrow(RangeError);
	});
});

describe('cancellation', () => {
	it('rejects at once when already aborted', async () => {
		await expect(findReturns(transitTestChart(), 'saturn', ANCHOR, AbortSignal.abort())).rejects.toMatchObject({
			name: 'AbortError'
		});
	});

	it('rejects when aborted right after the call', async () => {
		const controller = new AbortController();
		const pending = findReturns(transitTestChart(), 'saturn', ANCHOR, controller.signal);
		controller.abort();
		await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
	});

	it('lets a timer run during the search and stops with the given reason', async () => {
		const controller = new AbortController();
		const reason = new Error('replaced by a newer search');
		const pending = findReturns(transitTestChart(), 'saturn', ANCHOR, controller.signal);
		setTimeout(() => controller.abort(reason), 0);
		await expect(pending).rejects.toBe(reason);
	});
});
