import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { noonJd, transitTestChart } from '$lib/astro/__fixtures__/transitChart';
import { houseOf } from '$lib/astro/chart';
import { MINUTE, SKY_FROM, SKY_UNTIL } from '$lib/astro/electionMinutes';
import type * as Ephemeris from '$lib/astro/ephemeris';
import { bodyPosition, initEphemeris } from '$lib/astro/ephemeris';
import { RING_BODIES, TRANSIT_BODIES, type RingBody } from '$lib/astro/transits';
import { DEFAULT_SETTINGS, type Chart, type Zodiac } from '$lib/astro/types';
import { skyChanges, type SkyChange } from './skyChanges';

type Position = { lon: number; speed: number };

/** Records the moments asked for and can replace the sky with an invented one. */
const sky = vi.hoisted(() => ({
	asked: [] as number[],
	fake: null as ((jd: number, body: string) => { lon: number; speed: number }) | null
}));

vi.mock('$lib/astro/ephemeris', async (importOriginal) => {
	const original = await importOriginal<typeof Ephemeris>();
	return {
		...original,
		bodyPosition: (...args: Parameters<typeof original.bodyPosition>) => {
			sky.asked.push(args[0]);
			return sky.fake ? sky.fake(args[0], args[1]) : original.bodyPosition(...args);
		}
	};
});

beforeAll(async () => {
	await initEphemeris();
});
beforeEach(() => {
	sky.fake = null;
	sky.asked = [];
});

const SECOND = 1 / 86400;
const FROM = 2461000.25;
/** Uneven houses. The twelfth holds 0° Aries, and the fourth begins at CUSP. */
const CUSPS = [5, 40, 65, 95, 120, 150, 185, 220, 245, 275, 300, 330];
const CUSP = 95;
const PARKED = 130.25;

const signed = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;
const norm = (d: number) => ((d % 360) + 360) % 360;

/** One planet on an invented path, the others parked. */
function move(moving: RingBody, path: (jd: number) => Position): void {
	sky.fake = (jd, body) => {
		if (body !== moving) return { lon: PARKED, speed: 0 };
		const { lon, speed } = path(jd);
		return { lon: norm(lon), speed };
	};
}
const steady = (degree: number, exact: number, speed: number) => (jd: number) => ({
	lon: degree + speed * (jd - exact),
	speed
});
/** A station at `turn`, at the given degree: retrograde after it when bend > 0, direct when bend < 0. */
const turning = (degree: number, turn: number, bend: number) => (jd: number) => ({
	lon: degree - bend * (jd - turn) ** 2,
	speed: -2 * bend * (jd - turn)
});

/** A synthetic chart: only the cusps, the zodiac and whether the time is known matter here. */
function chartOf({ cusps = CUSPS, timeKnown = true }: { cusps?: number[] | null; timeKnown?: boolean } = {}): Chart {
	return {
		input: { jdUT: 2451545, lat: 0, lon: 0, timeKnown, settings: DEFAULT_SETTINGS },
		points: [],
		cusps,
		houseSystemUsed: null,
		aspects: [],
		elements: { fire: [], earth: [], air: [], water: [] },
		modes: { cardinal: [], fixed: [], mutable: [] },
		moonUncertain: !timeKnown
	};
}

/** The same changes in the same order, each within a second. */
function expectChanges(found: SkyChange[], expected: SkyChange[]): void {
	const withoutTime = (changes: SkyChange[]) => changes.map((change) => ({ ...change, jd: 0 }));
	expect(withoutTime(found)).toEqual(withoutTime(expected));
	expected.forEach(({ jd }, i) => expect(Math.abs(found[i].jd - jd)).toBeLessThanOrEqual(SECOND));
}

describe('house changes', () => {
	const exact = FROM + 10.3;

	it.each(CUSPS.map((cusp, i) => [i + 1, cusp]))('enters house %s forwards over its cusp at %s°', (house, cusp) => {
		move('saturn', steady(cusp, exact, 0.1));
		expectChanges(skyChanges(chartOf(), FROM, FROM + 20), [
			{ kind: 'house', moving: 'saturn', jd: exact, house, retrograde: false }
		]);
	});

	it.each(CUSPS.map((cusp, i) => [i || 12, cusp]))('returns to house %s backwards over %s°', (house, cusp) => {
		move('saturn', steady(cusp, exact, -0.1));
		expectChanges(skyChanges(chartOf(), FROM, FROM + 20), [
			{ kind: 'house', moving: 'saturn', jd: exact, house, retrograde: true }
		]);
	});

	it.each([0.1, -0.1])('finds a cusp at 0° Aries (%s° a day)', (speed) => {
		const cusps = CUSPS.map((cusp) => (cusp === 5 ? 0 : cusp));
		move('pluto', steady(0, exact, speed));
		expectChanges(skyChanges(chartOf({ cusps }), FROM, FROM + 20), [
			{ kind: 'house', moving: 'pluto', jd: exact, house: speed > 0 ? 1 : 12, retrograde: speed < 0 }
		]);
	});

	it('are given for Jupiter to Pluto only', () => {
		for (const body of RING_BODIES) {
			move(body, steady(CUSP, exact, 0.1));
			const slow = (TRANSIT_BODIES as readonly RingBody[]).includes(body);
			expect(skyChanges(chartOf(), FROM, FROM + 20)).toHaveLength(slow ? 1 : 0);
		}
	});
});

describe('retrograde motion', () => {
	it('gives both stations of a loop and all three moves over a cusp, in order', () => {
		const middle = FROM + 100.3;
		const half = 60;
		const turn = half / Math.sqrt(3);
		move('saturn', (jd) => {
			const x = jd - middle;
			return { lon: CUSP + 0.05 * (x ** 3 / half ** 2 - x), speed: 0.05 * ((3 * x ** 2) / half ** 2 - 1) };
		});
		expectChanges(skyChanges(chartOf(), FROM, FROM + 200), [
			{ kind: 'house', moving: 'saturn', jd: middle - half, house: 4, retrograde: false },
			{ kind: 'station', moving: 'saturn', jd: middle - turn, retrograde: true },
			{ kind: 'house', moving: 'saturn', jd: middle, house: 3, retrograde: true },
			{ kind: 'station', moving: 'saturn', jd: middle + turn, retrograde: false },
			{ kind: 'house', moving: 'saturn', jd: middle + half, house: 4, retrograde: false }
		]);
	});

	it('gives the stations of Mercury to Pluto, and none of the Sun and the Moon', () => {
		const turn = FROM + 20.4;
		for (const body of RING_BODIES) {
			for (const bend of [0.002, -0.002]) {
				move(body, turning(80, turn, bend));
				const turns = body !== 'sun' && body !== 'moon';
				expectChanges(
					skyChanges(chartOf(), FROM, FROM + 40),
					turns ? [{ kind: 'station', moving: body, jd: turn, retrograde: bend > 0 }] : []
				);
			}
		}
	});

	for (const bend of [0.002, -0.002]) {
		const inside = bend > 0 ? 3 : 4;
		const beyond = bend > 0 ? 4 : 3;

		it(`finds a cusp crossed a minute either side of a station (${bend})`, () => {
			const turn = FROM + 20.4;
			move('saturn', turning(CUSP + bend * MINUTE ** 2, turn, bend));
			expectChanges(skyChanges(chartOf(), FROM, FROM + 40), [
				{ kind: 'house', moving: 'saturn', jd: turn - MINUTE, house: beyond, retrograde: bend < 0 },
				{ kind: 'station', moving: 'saturn', jd: turn, retrograde: bend > 0 },
				{ kind: 'house', moving: 'saturn', jd: turn + MINUTE, house: inside, retrograde: bend > 0 }
			]);
		});

		it(`changes no house when it only touches the cusp or turns short of it (${bend})`, () => {
			const turn = Math.ceil(FROM) + 5;
			for (const short of [0, 1e-9, 0.2]) {
				move('saturn', turning(CUSP - Math.sign(bend) * short, turn, bend));
				const changes = skyChanges(chartOf(), FROM, FROM + 20);
				expect(changes.map((c) => c.kind)).toEqual(['station']);
			}
		});
	}
});

describe('without houses', () => {
	it.each([
		['the birth time is unknown', chartOf({ timeKnown: false })],
		['the chart has no cusps', chartOf({ cusps: null })]
	])('gives stations only when %s', (_, chart) => {
		const turn = FROM + 20.4;
		move('saturn', turning(CUSP + 0.2, turn, 0.002));
		expect(skyChanges(chartOf(), FROM, FROM + 40)).toHaveLength(3);
		expectChanges(skyChanges(chart, FROM, FROM + 40), [
			{ kind: 'station', moving: 'saturn', jd: turn, retrograde: true }
		]);
	});
});

describe('the interval', () => {
	it.each([0.125, -0.125])('includes its start and leaves out its end (%s° a day)', (speed) => {
		move('saturn', steady(CUSP, FROM, speed));
		expect(skyChanges(chartOf(), FROM, FROM + 5)).toEqual([
			{ kind: 'house', moving: 'saturn', jd: FROM, house: speed > 0 ? 4 : 3, retrograde: speed < 0 }
		]);
		expect(skyChanges(chartOf(), FROM - 5, FROM)).toEqual([]);
		expect(skyChanges(chartOf(), FROM - 5, FROM + 5)).toHaveLength(1);
	});

	it.each([0.002, -0.002])('gives a station between two intervals once (%s)', (bend) => {
		move('saturn', turning(80, FROM, bend));
		const count = (from: number, until: number) => skyChanges(chartOf(), from, until).length;
		expect(count(FROM - 5, FROM) + count(FROM, FROM + 5)).toBe(1);
	});

	it('can be empty or exactly 400 days', () => {
		move('saturn', steady(CUSP, FROM + 0.1, 0.01));
		expect(skyChanges(chartOf(), FROM, FROM)).toEqual([]);
		expect(skyChanges(chartOf(), FROM, FROM + 400)).toHaveLength(1);
	});

	it('is refused when invalid', () => {
		const chart = chartOf();
		for (const bad of [NaN, Infinity]) {
			expect(() => skyChanges(chart, bad, FROM)).toThrow(TypeError);
			expect(() => skyChanges(chart, FROM, bad)).toThrow(TypeError);
		}
		expect(() => skyChanges(chart, FROM, FROM - 1)).toThrow(RangeError);
		expect(() => skyChanges(chart, FROM, FROM + 400.5)).toThrow(RangeError);
	});

	it('asks for no position outside the ephemeris', () => {
		sky.fake = () => ({ lon: PARKED, speed: 0 });
		skyChanges(chartOf(), SKY_FROM - 5, SKY_FROM + 5);
		skyChanges(chartOf(), SKY_UNTIL - 5, SKY_UNTIL + 5);
		expect(sky.asked.length).toBeGreaterThan(0);
		expect(sky.asked.every((jd) => jd >= SKY_FROM && jd < SKY_UNTIL)).toBe(true);
		sky.asked = [];
		expect(skyChanges(chartOf(), SKY_UNTIL, SKY_UNTIL + 5)).toEqual([]);
		expect(sky.asked).toEqual([]);
	});
});

describe('the real sky', () => {
	const START = noonJd('2026-01-01');
	const DAYS = 400;
	/** Houses that follow the signs, so that every sign change is a house change. */
	const SIGNS = Array.from({ length: 12 }, (_, i) => i * 30);

	it('follows Saturn over 0° Aries, back and over it again in 2025 and 2026', () => {
		const from = noonJd('2025-04-01');
		const moves = skyChanges(chartOf({ cusps: SIGNS }), from, from + 365).flatMap((c) =>
			c.kind === 'house' && c.moving === 'saturn' ? [c] : []
		);
		expect(moves.map((c) => [c.house, c.retrograde])).toEqual([
			[1, false],
			[12, true],
			[1, false]
		]);
		['2025-05-25', '2025-09-01', '2026-02-14'].forEach((d, i) =>
			expect(Math.abs(moves[i].jd - noonJd(d))).toBeLessThanOrEqual(1)
		);
	});

	describe.each<Zodiac>(['tropical', 'sidereal-lahiri'])('%s', (zodiac) => {
		const charts = () => {
			const natal = transitTestChart(true, zodiac);
			return [natal, { ...natal, cusps: SIGNS }];
		};
		const at = (jd: number, body: RingBody) => bodyPosition(jd, body, zodiac);

		it('changes state between the minute before and the minute after', () => {
			const kinds = new Set<string>();
			for (const chart of charts()) {
				const changes = skyChanges(chart, START, START + DAYS);
				for (let i = 1; i < changes.length; i++) {
					expect(changes[i].jd).toBeGreaterThanOrEqual(changes[i - 1].jd);
				}
				for (const change of changes) {
					kinds.add(change.kind);
					const body = change.moving as RingBody;
					const before = at(change.jd - MINUTE, body);
					const after = at(change.jd + MINUTE, body);
					expect(after.speed < 0).toBe(change.retrograde);
					if (change.kind === 'station') {
						expect(before.speed < 0).toBe(!change.retrograde);
						// The longitude turns too: a day to either side lies behind a retrograde station, past a direct one.
						const { lon } = at(change.jd, body);
						for (const day of [-1, 1]) {
							expect(signed(at(change.jd + day, body).lon - lon) < 0).toBe(change.retrograde);
						}
					} else {
						expect(houseOf(after.lon, chart.cusps!)).toBe(change.house);
						expect(houseOf(before.lon, chart.cusps!)).not.toBe(change.house);
					}
				}
			}
			expect([...kinds].sort()).toEqual(['house', 'station']);
		}, 20_000);

		it('misses nothing an independent scan meets, four times a day', () => {
			for (const chart of charts()) {
				const scanned: string[] = [];
				for (const body of RING_BODIES) {
					if (body === 'sun' || body === 'moon') continue;
					const slow = (TRANSIT_BODIES as readonly RingBody[]).includes(body);
					let last = at(START, body);
					for (let i = 1; i <= DAYS * 4; i++) {
						const next = at(START + i / 4, body);
						if (next.speed < 0 !== last.speed < 0) scanned.push(`${body} station ${next.speed < 0}`);
						const house = houseOf(next.lon, chart.cusps!);
						if (slow && house !== houseOf(last.lon, chart.cusps!)) scanned.push(`${body} house ${house}`);
						last = next;
					}
				}
				const found = skyChanges(chart, START, START + DAYS).map((c) =>
					c.kind === 'station' ? `${c.moving} station ${c.retrograde}` : `${c.moving} house ${c.house}`
				);
				expect(found.sort()).toEqual(scanned.sort());
			}
		}, 20_000);
	});

	it('is sampled once a day per planet, with a little more for each change', () => {
		const chart = transitTestChart();
		sky.asked = [];
		const changes = skyChanges(chart, START, START + DAYS);
		expect(sky.asked.length).toBeLessThanOrEqual(8 * (DAYS + 2) + changes.length * 22);
	});
});
