import { describe, expect, it } from 'vitest';
import { TIMELINE, afterglow, progress } from '$lib/wheel/timeline';
import { FRAME_SWEEP, NORTH_TRACES, SOUTH_TRACES, pathOf } from './squareLayout';
import {
	FLIP_LOOK, SQUARE_TIMELINE, cornerWindow, flipState, flipWindow, goldWindow, inkWindow, labelFadeWindow, labelOffset, labelWindow,
	linesWindow, numberWindow, ornamentFadeWindow, pointAlong, shortWindow, squareTotal, titleWindow, traceWindow, turnFrom, turnWindow
} from './squareTimeline';

const SCALES = [1, SQUARE_TIMELINE.D9_SCALE];
const end = (w: { start: number; dur: number }) => w.start + w.dur;
const PARTS = Array.from({ length: 12 }, (_, i) => i);

function everyWindow(scale: number) {
	return [
		turnWindow(scale), linesWindow(scale), inkWindow(scale), shortWindow(scale), ornamentFadeWindow(scale), titleWindow(scale),
		...PARTS.flatMap((i) => [
			goldWindow(i, scale), flipWindow(i, scale), numberWindow(i, scale), cornerWindow(i, scale), labelWindow(i, scale),
			labelFadeWindow(i, scale)
		])
	];
}

describe('square chart timeline', () => {
	it('lasts 5170 ms, the D9 0.55 of that', () => {
		expect(squareTotal()).toBe(5170);
		expect(Math.abs(squareTotal(SQUARE_TIMELINE.D9_SCALE) - 0.55 * squareTotal())).toBeLessThan(1);
	});

	it('keeps the build up to the end of the inking as it was', () => {
		expect(turnWindow()).toEqual({ start: 0, dur: 1600 });
		expect(linesWindow()).toEqual({ start: 300, dur: 1100 });
		expect(inkWindow()).toEqual({ start: 1100, dur: 1100 });
		expect(shortWindow()).toEqual({ start: 1100, dur: 500 });
		expect(ornamentFadeWindow()).toEqual({ start: 1100, dur: 500 });
	});

	it('puts the flip phase where the owner approved it, overlapping the end of the inking', () => {
		expect(goldWindow(0)).toEqual({ start: 1500, dur: 380 });
		expect(goldWindow(1)).toEqual({ start: 1535, dur: 380 });
		expect(flipWindow(0)).toEqual({ start: 1850, dur: 560 });
		// The first parts turn while the diamond and the frame sweep are still being inked.
		expect(flipWindow(0).start).toBeLessThan(end(inkWindow()));
		expect(flipWindow(1)).toEqual({ start: 2020, dur: 560 });
		expect(flipWindow(11)).toEqual({ start: 3720, dur: 560 });
		expect(numberWindow(0)).toEqual({ start: 2350, dur: 380 });
		expect(cornerWindow(0)).toEqual({ start: 2350, dur: 350 });
		expect(labelWindow(0)).toEqual({ start: 2480, dur: 520 });
		expect(labelFadeWindow(0)).toEqual({ start: 2480, dur: 260 });
		expect(titleWindow()).toEqual({ start: 1850, dur: 600 });
		expect(end(labelWindow(11))).toBe(4870);
	});

	it('turns the parts one after another, in the flip order', () => {
		for (const scale of SCALES) {
			for (let i = 1; i < 12; i++) {
				expect(goldWindow(i, scale).start).toBeGreaterThan(goldWindow(i - 1, scale).start);
				expect(flipWindow(i, scale).start).toBeGreaterThan(flipWindow(i - 1, scale).start);
				expect(numberWindow(i, scale).start).toBeGreaterThan(numberWindow(i - 1, scale).start);
				expect(labelWindow(i, scale).start).toBeGreaterThan(labelWindow(i - 1, scale).start);
			}
		}
	});

	it('shows a part\'s number as it lands, its labels after', () => {
		for (const scale of SCALES) {
			for (const i of PARTS) {
				const flip = flipWindow(i, scale);
				const num = numberWindow(i, scale);
				// The number pops in over the last moment of the turn (past edge on) and is complete after the part lands.
				expect(num.start).toBeGreaterThan(flip.start + flip.dur / 2);
				expect(num.start).toBeLessThan(end(flip));
				expect(end(num)).toBeGreaterThan(end(flip));
				expect(cornerWindow(i, scale).start).toBe(num.start);
				expect(labelWindow(i, scale).start).toBeGreaterThan(end(flip));
				expect(labelFadeWindow(i, scale).start).toBe(labelWindow(i, scale).start);
			}
		}
	});

	it('has every gold face fully in before its part is edge on, and all of them before the first part lands', () => {
		for (const scale of SCALES) {
			for (const i of PARTS) {
				const flip = flipWindow(i, scale);
				expect(end(goldWindow(i, scale))).toBeLessThanOrEqual(flip.start + flip.dur / 2);
				expect(end(goldWindow(i, scale))).toBeLessThanOrEqual(end(flipWindow(0, scale)));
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
			for (const w of [linesWindow(scale), inkWindow(scale), shortWindow(scale)]) {
				expect(end(w) + TIMELINE.AFTERGLOW).toBeLessThan(total);
			}
		}
	});

	it('scales the D9 windows by 0.55', () => {
		const s = SQUARE_TIMELINE.D9_SCALE;
		expect(flipWindow(5, s).start).toBeCloseTo(flipWindow(5).start * s, 6);
		expect(flipWindow(5, s).dur).toBeCloseTo(560 * s, 6);
		expect(goldWindow(3, s).start).toBeCloseTo(goldWindow(3).start * s, 6);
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

describe('flipState', () => {
	const at = (i: number, share: number, scale = 1) => flipWindow(i, scale).start + share * flipWindow(i, scale).dur;

	it('shows nothing before the gold arrives', () => {
		for (const t of [-1, 0, 1400]) {
			const f = flipState(t, 0);
			expect(f.face).toBe(0);
			expect(f.theta).toBe(0);
			expect(f.glint).toBe(0);
			expect(f.axis).toBe(0);
			expect(f.tint).toBe(0);
		}
	});

	it('holds the gold face at full strength between the gold and the turn', () => {
		const f = flipState(flipWindow(5).start - 1, 5);
		expect(f.front).toBe(true);
		expect(f.face).toBeCloseTo(FLIP_LOOK.GOLD, 9);
		expect(f.turning).toBe(false);
		expect(f.axis).toBe(0);
		expect(f.glint).toBe(0);
	});

	it('turns edge on half way, with the glint and the axis at their brightest', () => {
		const f = flipState(at(2, 0.5), 2);
		expect(f.theta).toBeCloseTo(Math.PI / 2, 9);
		expect(f.turning).toBe(true);
		expect(f.axis).toBeCloseTo(1, 9);
		expect(f.glint).toBeCloseTo(FLIP_LOOK.GLINT, 6);
	});

	it('shows the gold front for the first half, the dark back for the second, the tint growing over it', () => {
		const a = flipState(at(4, 0.3), 4);
		expect(a.front).toBe(true);
		expect(a.face).toBeGreaterThan(FLIP_LOOK.GOLD * 0.72 - 1e-9);
		expect(a.tint).toBe(0);
		const b = flipState(at(4, 0.7), 4);
		expect(b.front).toBe(false);
		expect(b.face).toBeGreaterThan(0);
		expect(b.face).toBeLessThan(FLIP_LOOK.GOLD * FLIP_LOOK.BACK);
		expect(b.tint).toBeGreaterThan(0);
		expect(b.tint).toBeLessThan(1);
		// The angle goes up all the way.
		expect(b.theta).toBeGreaterThan(a.theta);
	});

	it('leaves nothing but the tint once the part has landed, and at Infinity', () => {
		for (const t of [end(flipWindow(7)), end(flipWindow(7)) + 500, Infinity]) {
			const f = flipState(t, 7);
			expect(f.theta).toBe(Math.PI);
			expect(f.face).toBe(0);
			expect(f.glint).toBe(0);
			expect(f.axis).toBe(0);
			expect(f.turning).toBe(false);
			expect(f.tint).toBe(1);
		}
		for (const scale of SCALES) for (const i of PARTS) expect(flipState(Infinity, i, scale).face).toBe(0);
	});

	it('runs the navamsa\'s flips on its own pace', () => {
		const f = flipState(at(3, 0.5, SQUARE_TIMELINE.D9_SCALE), 3, SQUARE_TIMELINE.D9_SCALE);
		expect(f.theta).toBeCloseTo(Math.PI / 2, 9);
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
