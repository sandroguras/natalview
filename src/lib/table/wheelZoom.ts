// Zoom and pan of the timing wheel. The drawing is a square around CENTER, in the units of polar().

/** The middle of the wheel on both axes. */
const CENTER = 500;
/** Magnifications. Whole steps between them, so that zooming back out ends exactly at the full wheel. */
export const LEVELS = [1, 1.5, 2, 3, 4] as const;
/** The part of the visible square that one arrow key press moves by. */
const ARROW_PART = 0.15;

export interface Zoom {
	/** Index in LEVELS. */
	step: number;
	/** The point in the middle of the view. */
	x: number;
	y: number;
}

/** The visible square: its top left corner and its side. */
export interface View {
	x: number;
	y: number;
	size: number;
}

/** The whole drawing. */
export const FIT: Readonly<Zoom> = { step: 0, x: CENTER, y: CENTER };

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** Keeps the view inside a drawing that reaches `half` units from its centre, also after the drawing shrinks. */
function settle(zoom: Zoom, half: number): Zoom {
	const step = clamp(zoom.step, 0, LEVELS.length - 1);
	const slack = half - half / LEVELS[step];
	return {
		step,
		x: clamp(zoom.x, CENTER - slack, CENTER + slack),
		y: clamp(zoom.y, CENTER - slack, CENTER + slack)
	};
}

export function viewOf(zoom: Zoom, half: number): View {
	const { step, x, y } = settle(zoom, half);
	const reach = half / LEVELS[step];
	return { x: x - reach, y: y - reach, size: 2 * reach };
}

/** Zooms around the middle of the current view. */
export function zoomBy(zoom: Zoom, half: number, steps: number): Zoom {
	const from = settle(zoom, half);
	return settle({ ...from, step: from.step + steps }, half);
}

/** Moves the view by wheel units, as far as the drawing goes. */
export function panBy(zoom: Zoom, half: number, dx: number, dy: number): Zoom {
	const from = settle(zoom, half);
	return settle({ ...from, x: from.x + dx, y: from.y + dy }, half);
}

/** The direction an arrow key moves the view in, in wheel units. Null for any other key. */
export function arrowPan(key: string, view: View): [number, number] | null {
	const by = view.size * ARROW_PART;
	switch (key) {
		case 'ArrowLeft':
			return [-by, 0];
		case 'ArrowRight':
			return [by, 0];
		case 'ArrowUp':
			return [0, -by];
		case 'ArrowDown':
			return [0, by];
		default:
			return null;
	}
}

/** The smallest move that shows a point with `margin` units around it. */
export function reveal(zoom: Zoom, half: number, [x, y]: readonly [number, number], margin: number): Zoom {
	const view = viewOf(zoom, half);
	const shift = (point: number, start: number) =>
		point - margin < start ? point - margin - start : Math.max(0, point + margin - start - view.size);
	return panBy(zoom, half, shift(x, view.x), shift(y, view.y));
}

/** The wheel point under a pointer. `box` is the drawing on the screen. */
export function toWheel(
	view: View,
	box: Pick<DOMRect, 'left' | 'top' | 'width'>,
	clientX: number,
	clientY: number
): [number, number] {
	const unit = view.size / box.width;
	return [view.x + (clientX - box.left) * unit, view.y + (clientY - box.top) * unit];
}

/** Whether a press has moved far enough, in CSS pixels, to be a drag. Fingers are less steady than a mouse. */
export function isDrag(dx: number, dy: number, pointerType: string): boolean {
	return Math.hypot(dx, dy) >= (pointerType === 'mouse' ? 4 : 10);
}
