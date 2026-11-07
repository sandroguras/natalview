import { beforeAll, describe, expect, it } from 'vitest';
import en from '$lib/i18n/messages/en';
import { buildChart } from '$lib/astro/chart';
import { initEphemeris } from '$lib/astro/ephemeris';
import { julianDayUT } from '$lib/astro/julian';
import { DEFAULT_SETTINGS, type Chart, type Point } from '$lib/astro/types';
import { buildTableModel as buildWithNames, pairTableMs, PAIR_TABLE_MS, quickCellAt, quickRowWindow, rowPhase } from './tableModel';

const buildTableModel = (c: Chart) => buildWithNames(c, en.bodies);

const pt = (id: Point['id'], lon: number): Point => ({ id, lon, speed: 0, retrograde: false, sign: Math.floor(lon / 30), house: null });
const synthetic = (points: Point[], aspects: Chart['aspects']): Chart => ({
	input: { jdUT: 0, lat: 0, lon: 0, timeKnown: false, settings: DEFAULT_SETTINGS },
	points, cusps: null, houseSystemUsed: null, aspects,
	elements: { fire: [], earth: [], air: [], water: [] }, modes: { cardinal: [], fixed: [], mutable: [] }, moonUncertain: true
});

beforeAll(async () => {
	await initEphemeris();
});

describe('buildTableModel', () => {
	const real = (timeKnown: boolean) =>
		buildChart({ jdUT: julianDayUT(2000, 1, 1, 12), lat: 51.5074, lon: -0.1278, timeKnown, settings: DEFAULT_SETTINGS });

	it('has 17 rows for a full chart', () => expect(buildTableModel(real(true))).toHaveLength(17));
	it('has 13 rows when the time is unknown', () => expect(buildTableModel(real(false))).toHaveLength(13));

	it('builds a staircase: row i has i + 1 cells ending in the diagonal', () => {
		const rows = buildTableModel(real(true));
		rows.forEach((r, i) => {
			expect(r.cells).toHaveLength(i + 1);
			expect(r.cells[i]).toEqual({ kind: 'diagonal' });
		});
	});

	it('formats the position', () => {
		const [sun] = buildTableModel(real(true));
		expect(sun).toMatchObject({ id: 'sun', name: 'Sun', sign: 9, degMin: "10°22'", house: 10 });
	});

	it('marks a tight aspect', () => {
		const rows = buildTableModel(synthetic([pt('sun', 0), pt('moon', 120.4)], [{ a: 'sun', b: 'moon', type: 'trine', orb: 0.4, applying: true }]));
		expect(rows[1].cells[0]).toEqual({ kind: 'aspect', type: 'trine', orb: 0.4, applying: true, tight: true, wide: false });
	});

	it('marks a wide aspect', () => {
		const rows = buildTableModel(synthetic([pt('sun', 0), pt('moon', 97)], [{ a: 'sun', b: 'moon', type: 'square', orb: 7, applying: false }]));
		expect(rows[1].cells[0]).toMatchObject({ kind: 'aspect', tight: false, wide: true });
	});

	it('leaves pairs without an aspect empty', () => {
		const rows = buildTableModel(synthetic([pt('sun', 0), pt('moon', 45)], []));
		expect(rows[1].cells[0]).toEqual({ kind: 'empty' });
	});
});

describe('rowPhase', () => {
	it('waits before the row starts', () => expect(rowPhase(0, false, 0)).toBe('waiting'));
	it('is live while its planet travels', () => expect(rowPhase(0, false, 2400)).toBe('live'));
	it('is done at the end', () => expect(rowPhase(0, false, Infinity)).toBe('done'));
});

describe('quick pace', () => {
	const pace = { rows: 17, ms: 1000 };
	it('lands the first row at once and the last one exactly at the end', () => {
		expect(quickRowWindow(0, pace).start).toBe(0);
		const last = quickRowWindow(16, pace);
		expect(last.start + last.dur).toBeCloseTo(1000);
	});
	it('starts the rows evenly, top to bottom', () => {
		const starts = Array.from({ length: 17 }, (_, i) => quickRowWindow(i, pace).start);
		for (let i = 1; i < starts.length; i++) expect(starts[i] - starts[i - 1]).toBeCloseTo(starts[1]);
	});
	it("pops a row's cells while that row is landing, not after all rows", () => {
		for (let i = 0; i < 17; i++) {
			const w = quickRowWindow(i, pace);
			expect(quickCellAt(i, pace)).toBeGreaterThan(w.start);
			expect(quickCellAt(i, pace)).toBeLessThan(w.start + w.dur);
		}
	});
	it('drives rowPhase when given, angles included', () => {
		expect(rowPhase(16, true, 999, pace)).toBe('live');
		expect(rowPhase(16, true, 1001, pace)).toBe('done');
		expect(rowPhase(0, false, 0, pace)).toBe('live');
	});
	it('handles a single row', () => expect(quickRowWindow(0, { rows: 1, ms: 1000 }).start).toBe(0));
});

describe('pairTableMs', () => {
	it('defaults to a second', () => {
		expect(PAIR_TABLE_MS).toBe(1000);
		expect(pairTableMs('')).toBe(1000);
	});
	it('takes ?anim from the link', () => expect(pairTableMs('?anim=600')).toBe(600));
	it('ignores nonsense and extremes', () => {
		for (const q of ['?anim=fast', '?anim=0', '?anim=50', '?anim=20000', '?anim=']) expect(pairTableMs(q)).toBe(1000);
	});
});
