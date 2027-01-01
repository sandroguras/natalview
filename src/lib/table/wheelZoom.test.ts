import { describe, expect, it } from 'vitest';
import { FIT, LEVELS, arrowPan, isDrag, panBy, reveal, toWheel, viewOf, zoomBy } from './wheelZoom';

/** The wheel alone, and with six layers around it. */
const HALVES = [500, 736];
const LAST = LEVELS.length - 1;

describe('timing wheel zoom', () => {
	it.each(HALVES)('shows the whole drawing when fit (half %i)', (half) => {
		expect(viewOf(FIT, half)).toEqual({ x: 500 - half, y: 500 - half, size: 2 * half });
		expect(panBy(FIT, half, 300, -300)).toEqual(FIT);
	});

	it('returns exactly to fit after zooming in, panning and zooming out', () => {
		let zoom = zoomBy(FIT, 736, 1);
		for (let i = 0; i < 10; i++) zoom = zoomBy(zoom, 736, 1);
		expect(zoom.step).toBe(LAST);
		zoom = panBy(zoom, 736, 123.4, -56.7);
		for (let i = 0; i < 10; i++) zoom = zoomBy(zoom, 736, -1);
		expect(zoom).toEqual(FIT);
	});

	it('keeps the middle of the view while zooming in', () => {
		const from = panBy({ ...FIT, step: 2 }, 500, 90, -40);
		expect(zoomBy(from, 500, 1)).toEqual({ step: 3, x: 590, y: 460 });
	});

	it.each(HALVES)('never leaves the drawing (half %i)', (half) => {
		for (let step = 0; step <= LAST; step++) {
			for (const [dx, dy] of [
				[-5000, -5000],
				[5000, 5000],
				[-5000, 5000]
			]) {
				const view = viewOf(panBy({ ...FIT, step }, half, dx, dy), half);
				for (const start of [view.x, view.y]) {
					expect(start).toBeGreaterThanOrEqual(500 - half - 1e-9);
					expect(start + view.size).toBeLessThanOrEqual(500 + half + 1e-9);
				}
			}
		}
	});

	it('stays inside when removed layers make the drawing smaller', () => {
		const corner = panBy({ ...FIT, step: 2 }, 736, 5000, 5000);
		const view = viewOf(corner, 500);
		expect(view).toEqual({ x: 500, y: 500, size: 500 });
	});

	it('finds the wheel point under the pointer at every scale', () => {
		const box = { left: 37, top: -210, width: 312 };
		for (let step = 0; step <= LAST; step++) {
			const view = viewOf(panBy({ ...FIT, step }, 736, 140, -90), 736);
			const point = [view.x + view.size * 0.3, view.y + view.size * 0.8];
			const scale = box.width / view.size;
			const [x, y] = toWheel(
				view,
				box,
				box.left + (point[0] - view.x) * scale,
				box.top + (point[1] - view.y) * scale
			);
			expect(x).toBeCloseTo(point[0], 6);
			expect(y).toBeCloseTo(point[1], 6);
		}
	});

	it('moves the view with the arrow keys alone', () => {
		const view = { x: 250, y: 250, size: 500 };
		expect(arrowPan('ArrowRight', view)).toEqual([75, 0]);
		expect(arrowPan('ArrowLeft', view)).toEqual([-75, 0]);
		expect(arrowPan('ArrowDown', view)).toEqual([0, 75]);
		expect(arrowPan('ArrowUp', view)).toEqual([0, -75]);
		for (const key of ['Tab', 'Enter', ' ', 'Home']) expect(arrowPan(key, view)).toBeNull();
	});

	it('brings a focused planet into view and otherwise stays put', () => {
		const zoom = { ...FIT, step: 2 };
		expect(reveal(zoom, 500, [500, 600], 36)).toEqual(zoom);
		expect(reveal(zoom, 500, [132, 500], 36)).toEqual({ step: 2, x: 346, y: 500 });
		expect(reveal(zoom, 500, [500, 868], 36)).toEqual({ step: 2, x: 500, y: 654 });
	});

	it('tells a tap from a drag', () => {
		expect(isDrag(2, 2, 'mouse')).toBe(false);
		expect(isDrag(3, 4, 'mouse')).toBe(true);
		expect(isDrag(5, 5, 'touch')).toBe(false);
		expect(isDrag(0, -12, 'touch')).toBe(true);
	});
});
