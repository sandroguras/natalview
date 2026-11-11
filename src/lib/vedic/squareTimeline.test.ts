import { describe, expect, it } from 'vitest';
import { TIMELINE, afterglow, progress } from '$lib/wheel/timeline';
import { FRAME_SWEEP, NORTH_TRACES, SOUTH_TRACES, pathOf } from './squareLayout';
import {
	SQUARE_TIMELINE, cornerWindow, inkWindow, labelFadeWindow, labelOffset, labelWindow, linesWindow, markWindow,
	numberWindow, ornamentFadeWindow, pointAlong, shortWindow, squareTotal, traceWindow, turnFrom, turnWindow
} from './squareTimeline';

const SCALES = [1, SQUARE_TIMELINE.D9_SCALE];
const end = (w: { start: number; dur: number }) => w.start + w.dur;

function everyWindow(scale: number) {
	return [
		turnWindow(scale), linesWindow(scale), inkWindow(scale), shortWindow(scale), ornamentFadeWindow(scale),
		markWindow(scale), cornerWindow(scale),
		...Array.from({ length: 12 }, (_, k) => numberWindow(k, scale)),
		...Array.from({ length: 12 }, (_, k) => labelWindow(k, scale)),
		...Array.from({ length: 12 }, (_, k) => labelFadeWindow(k, scale))
	];
}

describe('square chart timeline', () => {
	it('lasts 4630 ms, the D9 0.55 of that', () => {
		expect(squareTotal()).toBe(4630);
		expect(Math.abs(squareTotal(SQUARE_TIMELINE.D9_SCALE) - 0.55 * squareTotal())).toBeLessThan(1);
	});

	it('puts the phases where the design has them', () => {
		expect(turnWindow()).toEqual({ start: 0, dur: 1600 });
		expect(linesWindow()).toEqual({ start: 300, dur: 1100 });
		expect(inkWindow()).toEqual({ start: 1100, dur: 1100 });
		expect(shortWindow()).toEqual({ start: 1100, dur: 500 });
		expect(ornamentFadeWindow()).toEqual({ start: 1100, dur: 500 });
		expect(markWindow()).toEqual({ start: 2100, dur: 500 });
		expect(cornerWindow()).toEqual({ start: 2100, dur: 350 });
		expect(numberWindow(0)).toEqual({ start: 2300, dur: 380 });
		expect(labelWindow(0)).toEqual({ start: 2420, dur: 700 });
		expect(labelFadeWindow(0)).toEqual({ start: 2420, dur: 500 });
		expect(end(labelWindow(11))).toBe(4330);
	});

	it('lights the houses one after another', () => {
		for (const scale of SCALES) {
			for (let k = 1; k < 12; k++) {
				expect(numberWindow(k, scale).start).toBeGreaterThan(numberWindow(k - 1, scale).start);
				expect(labelWindow(k, scale).start).toBeGreaterThan(labelWindow(k - 1, scale).start);
				// Each house's labels follow its number.
				expect(labelWindow(k, scale).start).toBeGreaterThan(numberWindow(k, scale).start);
			}
		}
	});

	it('ends every window, and every afterglow, before the build is over', () => {
		for (const scale of SCALES) {
			const total = squareTotal(scale);
			for (const w of everyWindow(scale)) {
				expect(end(w)).toBeLessThan(total);
				expect(w.dur).toBeGreaterThan(0);
			}
			for (const w of [linesWindow(scale), inkWindow(scale), shortWindow(scale), cornerWindow(scale)]) {
				expect(end(w) + TIMELINE.AFTERGLOW).toBeLessThan(total);
			}
		}
	});

	it('scales the D9 windows by 0.55', () => {
		const s = SQUARE_TIMELINE.D9_SCALE;
		expect(numberWindow(5, s).start).toBeCloseTo(numberWindow(5).start * s, 6);
		expect(labelWindow(7, s).dur).toBeCloseTo(labelWindow(7).dur * s, 6);
		expect(linesWindow(s).start).toBeCloseTo(300 * s, 6);
	});

	it('is complete at Infinity: every window done, no afterglow left', () => {
		for (const scale of SCALES) {
			for (const w of everyWindow(scale)) {
				expect(progress(Infinity, w)).toBe(1);
				expect(afterglow(Infinity, w)).toBe(0);
			}
		}
	});

	it('has not begun before the clock starts (an unseen D9 at -1)', () => {
		for (const w of everyWindow(SQUARE_TIMELINE.D9_SCALE)) expect(progress(-1, w)).toBe(0);
	});

	it('picks the window of a trace by its phase', () => {
		expect(traceWindow('lines')).toEqual(linesWindow());
		expect(traceWindow('ink', 0.55)).toEqual(inkWindow(0.55));
		expect(traceWindow('short')).toEqual(shortWindow());
	});
});

describe('turnFrom', () => {
	it('turns forward between 30 and 120 degrees and lands on a quarter turn', () => {
		for (let a = 0; a <= 720; a += 7) {
			const from = turnFrom(a);
			expect(from).toBeGreaterThanOrEqual(-120);
			expect(from).toBeLessThanOrEqual(-30);
			// The start looks the same as the idle angle: a diamond is the same every 90 degrees.
			const q = (from - a) / 90;
			expect(Math.abs(q - Math.round(q))).toBeLessThan(1e-9);
		}
	});

	it('works for negative and fractional angles', () => {
		for (const a of [-10, -95.5, 12.25, 59.99, 60, 60.01]) {
			const from = turnFrom(a);
			expect(from).toBeGreaterThanOrEqual(-120);
			expect(from).toBeLessThanOrEqual(-30);
			const q = (from - a) / 90;
			expect(Math.abs(q - Math.round(q))).toBeLessThan(1e-9);
		}
	});
});

describe('pointAlong', () => {
	const L: [number, number][] = [[0, 0], [100, 0], [100, 100]];

	it('returns the ends at 0 and 1', () => {
		expect(pointAlong(L, 0)).toEqual([0, 0]);
		expect(pointAlong(L, 1)).toEqual([100, 100]);
	});

	it('reaches the corner at its share of the length', () => {
		expect(pointAlong(L, 0.5)).toEqual([100, 0]);
		expect(pointAlong(L, 0.25)).toEqual([50, 0]);
		expect(pointAlong(L, 0.75)).toEqual([100, 50]);
	});

	it('clamps outside 0 to 1, and handles a single segment', () => {
		expect(pointAlong(L, -1)).toEqual([0, 0]);
		expect(pointAlong(L, 2)).toEqual([100, 100]);
		expect(pointAlong([[0, 0], [300, 300]], 0.5)).toEqual([150, 150]);
	});
});

describe('labelOffset', () => {
	it('starts 70% of the way out from the centre and ends on the target', () => {
		expect(labelOffset([150, 70], 1)).toEqual([0, 0]);
		const [dx, dy] = labelOffset([150, 70], 0);
		// 70% of the way from (150,150) to (150,70) is (150,94): 24 units below the target.
		expect(dx).toBeCloseTo(0, 9);
		expect(dy).toBeCloseTo(24, 9);
		const [ex, ey] = labelOffset([26, 225], 0.5);
		expect(ex).toBeCloseTo((150 - 26) * 0.3 * 0.5, 9);
		expect(ey).toBeCloseTo((150 - 225) * 0.3 * 0.5, 9);
	});
});

describe('traces', () => {
	it('draws the North lines from the traces: four half-diagonals and the diamond closed', () => {
		expect(pathOf(NORTH_TRACES)).toBe('M0 0L150 150M300 0L150 150M300 300L150 150M0 300L150 150M150 0L0 150L150 300L300 150Z');
	});

	it('draws the South grid from the traces', () => {
		expect(pathOf(SOUTH_TRACES)).toBe('M75 0L75 300M225 0L225 300M0 75L300 75M0 225L300 225M150 0L150 75M150 300L150 225M0 150L75 150M300 150L225 150');
	});

	it('inks North: diagonals from the corners to the centre, the diamond both ways from the top vertex', () => {
		const diagonals = NORTH_TRACES.filter((t) => t.phase === 'lines');
		expect(diagonals).toHaveLength(4);
		for (const d of diagonals) {
			expect(d.points.at(-1)).toEqual([150, 150]);
			expect(d.turns).toBe(false);
		}
		const diamond = NORTH_TRACES.filter((t) => t.phase === 'ink');
		expect(diamond).toHaveLength(2);
		for (const d of diamond) {
			expect(d.points[0]).toEqual([150, 0]);
			expect(d.points.at(-1)).toEqual([150, 300]);
			expect(d.turns).toBe(true);
		}
	});

	it('inks South: four long lines, then four short ones from the frame inward', () => {
		expect(SOUTH_TRACES.filter((t) => t.phase === 'lines')).toHaveLength(4);
		const short = SOUTH_TRACES.filter((t) => t.phase === 'short');
		expect(short).toHaveLength(4);
		for (const s of short) {
			const [x, y] = s.points[0];
			expect(x === 0 || x === 300 || y === 0 || y === 300).toBe(true);
		}
		expect(SOUTH_TRACES.every((t) => !t.turns)).toBe(true);
	});

	it('sweeps the outer frame both ways from the top middle to the bottom middle', () => {
		expect(FRAME_SWEEP).toHaveLength(2);
		for (const s of FRAME_SWEEP) {
			expect(s[0]).toEqual([150, -3.5]);
			expect(s.at(-1)).toEqual([150, 303.5]);
			// Every corner on the outer frame, 3.5 u outside the square.
			for (const [x, y] of s) expect(x === -3.5 || x === 303.5 || y === -3.5 || y === 303.5).toBe(true);
		}
	});
});
