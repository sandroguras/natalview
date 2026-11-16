/**
 * The speech-bubble tooltip of the chart tables (the home table's names and aspects, the Vedic table's names): what
 * it says, and where it sits next to what was tapped.
 */
export interface TipContent {
	id: string;
	title: string;
	/** Small line under the title (the aspect, its orb and whether it's applying). */
	kicker?: string;
	text: string | null;
	/** Parts under a line, each with its own title: the house text under the sign text. */
	subs?: { title: string; text: string }[];
	/** Small print at the end: what the aspect itself is. */
	note?: string;
}

export interface Tip extends TipContent {
	x: number;
	y: number;
	/** Where the bubble's pointer sits, from the bubble's left edge, so it points at what was tapped. */
	ax: number;
	above: boolean;
	/** The top and bottom of what was tapped, to move the bubble to its other side once its height is known. */
	from: { top: number; bottom: number };
	/** Too tall for either side: it covers what was tapped, so it has no pointer. */
	loose?: boolean;
}

/** Below this width (px) the bubble spans the screen less its margins, as TipBubble's CSS does. */
export const PHONE = 480;

type Rect = Pick<DOMRect, 'left' | 'top' | 'bottom' | 'width'>;

/**
 * The tip for what was tapped, placed under it (above it near the bottom of the screen) and kept on screen. A second
 * tap on the same thing closes it: null.
 */
export function toggleTip(open: Tip | null, t: TipContent, r: Rect, view: { width: number; height: number }): Tip | null {
	if (open?.id === t.id) return null;
	const above = r.bottom + (t.subs?.length || t.note ? 300 : 180) > view.height;
	// Kept on screen: an aspect cell near the right edge would push the bubble off it.
	// Phones: the full width, so a long text runs fewer lines and still fits above or under the name.
	const width = view.width < PHONE ? view.width - 32 : Math.min(18 * 16, view.width - 32);
	// A short name ("月") moves the bubble left, so its pointer can reach the word's middle.
	const x = view.width < PHONE ? 16 : Math.max(8, Math.min(r.left - Math.max(0, 18 - r.width / 2), view.width - 8 - width));
	const ax = Math.max(12, Math.min(r.left + Math.min(r.width / 2, 26) - 6 - x, width - 24));
	return { ...t, x, y: above ? r.top - 10 : r.bottom + 10, ax, above, from: { top: r.top, bottom: r.bottom } };
}

/**
 * The tip at its real height: moved to the other side of what was tapped when it would run off the screen on this
 * side and the other has more room; taller than either side, kept on screen over what was tapped (`loose`, without
 * its pointer). The same tip when it can stay as it is.
 */
export function fitTip(tip: Tip, height: number, viewHeight: number): Tip {
	const below = viewHeight - 8 - (tip.from.bottom + 10);
	const above = tip.from.top - 10 - 8;
	const up = tip.above ? !(height > above && below > above) : height > below && above > below;
	const at = up ? tip.from.top - 10 : tip.from.bottom + 10;
	const y = up ? Math.min(viewHeight - 8, Math.max(at, 8 + height)) : Math.max(8, Math.min(at, viewHeight - 8 - height));
	const loose = y !== at;
	if (up === tip.above && y === tip.y && loose === !!tip.loose) return tip;
	return { ...tip, above: up, y, loose };
}

/** `toggleTip` for a click on the element that opens it, in this window. */
export function toggleTipAt(open: Tip | null, t: TipContent, e: MouseEvent): Tip | null {
	const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
	return toggleTip(open, t, r, { width: window.innerWidth, height: window.innerHeight });
}
