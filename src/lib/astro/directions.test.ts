import { beforeAll, describe, expect, it } from 'vitest';
import { transitTestChart } from './__fixtures__/transitChart';
import { separation } from './aspects';
import { buildChart } from './chart';
import { directionsAt, type DirectionMode } from './directions';
import { initEphemeris } from './ephemeris';
import { norm360 } from './format';
import { elementOf, modeOf } from './glyphs';
import type { BodyId, Chart } from './types';

beforeAll(async () => {
	await initEphemeris();
});

const YEAR = 365.2422;
const MODES: DirectionMode[] = ['progressed', 'arc'];
const ANGLES: BodyId[] = ['fortune', 'vertex', 'asc', 'mc'];

const after = (chart: Chart, years: number) => chart.input.jdUT + years * YEAR;
function pointOf(chart: Chart, id: BodyId) {
	const p = chart.points.find((q) => q.id === id);
	if (!p) throw new Error(`no ${id}`);
	return p;
}

describe('directionsAt', () => {
	it.each(MODES)('starts from the natal positions at birth (%s)', (mode) => {
		const natal = transitTestChart();
		const { chart, progressedJD, arc } = directionsAt(natal, natal.input.jdUT, mode);
		expect(progressedJD).toBe(natal.input.jdUT);
		expect(arc).toBe(0);
		expect(chart.points.map((p) => p.id)).toEqual(natal.points.map((p) => p.id));
		for (const p of natal.points) expect(separation(pointOf(chart, p.id).lon, p.lon)).toBeLessThan(1e-9);
	});

	it.each(MODES)('counts one ephemeris day for each tropical year (%s)', (mode) => {
		const natal = transitTestChart();
		const { progressedJD, arc } = directionsAt(natal, after(natal, 30), mode);
		expect(progressedJD - natal.input.jdUT).toBeCloseTo(30, 7);
		// The Sun moves between about 0.95° and 1.02° a day.
		expect(arc).toBeGreaterThan(28.4);
		expect(arc).toBeLessThan(30.7);
	});

	it('gives both modes the same instant, arc and Sun', () => {
		const natal = transitTestChart();
		const progressed = directionsAt(natal, after(natal, 41.7), 'progressed');
		const directed = directionsAt(natal, after(natal, 41.7), 'arc');
		expect(directed.progressedJD).toBe(progressed.progressedJD);
		expect(directed.arc).toBe(progressed.arc);
		expect(separation(pointOf(directed.chart, 'sun').lon, pointOf(progressed.chart, 'sun').lon)).toBeLessThan(1e-9);
	});

	it.each(MODES)('rejects moments before birth and missing numbers (%s)', (mode) => {
		const natal = transitTestChart();
		for (const target of [natal.input.jdUT - 1 / 86400, NaN, Infinity, -Infinity]) {
			expect(() => directionsAt(natal, target, mode)).toThrow(RangeError);
		}
	});

	it.each(MODES)('leaves the natal chart as it was (%s)', (mode) => {
		const natal = transitTestChart();
		const before = structuredClone(natal);
		directionsAt(natal, after(natal, 35), mode);
		expect(natal).toEqual(before);
	});

	it.each(MODES)('has no angles or houses without a birth time (%s)', (mode) => {
		const natal = transitTestChart(false);
		const { chart } = directionsAt(natal, after(natal, 30), mode);
		expect(chart.cusps).toBeNull();
		expect(chart.houseSystemUsed).toBeNull();
		expect(chart.moonUncertain).toBe(true);
		expect(chart.input.timeKnown).toBe(false);
		expect(chart.points.filter((p) => ANGLES.includes(p.id))).toEqual([]);
		expect(chart.points.every((p) => p.house === null)).toBe(true);
	});

	it.each(MODES)('stays in the sidereal zodiac of the chart (%s)', (mode) => {
		const tropical = transitTestChart();
		const sidereal = transitTestChart(true, 'sidereal-lahiri');
		const a = directionsAt(tropical, after(tropical, 30), mode);
		const b = directionsAt(sidereal, after(sidereal, 30), mode);
		expect(b.chart.input.settings.zodiac).toBe('sidereal-lahiri');
		expect(Math.abs(a.arc - b.arc)).toBeLessThan(0.01);
		for (const id of ['sun', 'saturn', 'asc'] as const) {
			const ayanamsa = norm360(pointOf(a.chart, id).lon - pointOf(b.chart, id).lon);
			expect(ayanamsa).toBeGreaterThan(23);
			expect(ayanamsa).toBeLessThan(25);
		}
	});
});

describe('progressed chart', () => {
	it('is the full chart of the progressed instant, with quotidian angles', () => {
		const natal = transitTestChart();
		const { chart, progressedJD } = directionsAt(natal, after(natal, 30.25), 'progressed');
		expect(chart).toEqual(buildChart({ ...natal.input, jdUT: progressedJD }));
		// A quarter of a year is a quarter turn of the Earth, far more than the solar arc moves the MC.
		const birthday = directionsAt(natal, after(natal, 30), 'progressed').chart;
		const turned = norm360(pointOf(chart, 'mc').lon - pointOf(birthday, 'mc').lon);
		expect(turned).toBeGreaterThan(75);
		expect(turned).toBeLessThan(105);
	});
});

describe('solar arc chart', () => {
	it('turns every point and cusp by the same arc and keeps the houses', () => {
		const natal = transitTestChart();
		const { chart, arc } = directionsAt(natal, after(natal, 47), 'arc');
		expect(chart.points.map((p) => [p.id, p.house])).toEqual(natal.points.map((p) => [p.id, p.house]));
		for (const p of natal.points) {
			expect(separation(pointOf(chart, p.id).lon, p.lon + arc)).toBeLessThan(1e-9);
		}
		expect(chart.cusps).toHaveLength(12);
		natal.cusps?.forEach((cusp, i) => {
			expect(separation(chart.cusps?.[i] ?? NaN, cusp + arc)).toBeLessThan(1e-9);
		});
		expect(chart.input).toEqual(natal.input);
		expect(chart.houseSystemUsed).toBe(natal.houseSystemUsed);
		expect(chart.moonUncertain).toBe(false);
	});

	it('moves everything at the speed of the progressed Sun, with nothing retrograde or applying', () => {
		const natal = transitTestChart();
		// The mean node always moves backwards, so the natal chart has a retrograde to lose.
		expect(pointOf(natal, 'node').retrograde).toBe(true);
		const { chart } = directionsAt(natal, after(natal, 47), 'arc');
		const sun = pointOf(directionsAt(natal, after(natal, 47), 'progressed').chart, 'sun');
		expect(chart.points.every((p) => p.speed === sun.speed && !p.retrograde)).toBe(true);
		expect(chart.aspects.some((a) => a.applying)).toBe(false);
	});

	it('keeps the natal aspects and their orbs', () => {
		const natal = transitTestChart();
		const { chart } = directionsAt(natal, after(natal, 47), 'arc');
		expect(chart.aspects.length).toBeGreaterThan(0);
		expect(chart.aspects.map((a) => [a.a, a.b, a.type])).toEqual(natal.aspects.map((a) => [a.a, a.b, a.type]));
		chart.aspects.forEach((a, i) => expect(a.orb).toBeCloseTo(natal.aspects[i].orb, 8));
	});

	it('counts elements and modes from the directed signs', () => {
		const natal = transitTestChart();
		const { chart } = directionsAt(natal, after(natal, 47), 'arc');
		for (const p of chart.points) {
			expect(p.sign).toBe(Math.floor(p.lon / 30));
			expect(chart.elements[elementOf(p.sign)]).toContain(p.id);
			expect(chart.modes[modeOf(p.sign)]).toContain(p.id);
		}
		expect(Object.values(chart.elements).flat()).toHaveLength(chart.points.length);
		expect(Object.values(chart.modes).flat()).toHaveLength(chart.points.length);
	});

	it('crosses 0° Aries cleanly', () => {
		// The invented birth has the Sun late in Pisces.
		const natal = transitTestChart();
		expect(pointOf(natal, 'sun').sign).toBe(11);
		const { chart, arc } = directionsAt(natal, after(natal, 10), 'arc');
		expect(arc).toBeGreaterThan(9);
		expect(arc).toBeLessThan(11);
		expect(pointOf(chart, 'sun').sign).toBe(0);
		expect(chart.points.every((p) => p.lon >= 0 && p.lon < 360)).toBe(true);
		expect(chart.cusps?.every((cusp) => cusp >= 0 && cusp < 360)).toBe(true);
	});

	it('starts the arc again after a full circle', () => {
		const natal = transitTestChart();
		const { arc } = directionsAt(natal, after(natal, 370), 'arc');
		expect(arc).toBeGreaterThan(3);
		expect(arc).toBeLessThan(7);
	});

	it('keeps asteroids and custom aspect settings in both modes', () => {
		const base = transitTestChart();
		const advanced = { disabled: ['square' as const], orbs: { trine: 2 }, asteroids: ['ceres' as const] };
		const natal = buildChart({ ...base.input, settings: { ...base.input.settings, advanced } });
		for (const mode of MODES) {
			const { chart } = directionsAt(natal, after(natal, 30), mode);
			expect(chart.input.settings).toEqual(natal.input.settings);
			expect(pointOf(chart, 'ceres').house).not.toBeNull();
			expect(chart.aspects.some((a) => a.type === 'square')).toBe(false);
			expect(chart.aspects.filter((a) => a.type === 'trine').every((a) => a.orb <= 2)).toBe(true);
		}
	});
});
