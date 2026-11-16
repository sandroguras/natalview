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
}

type Rect = Pick<DOMRect, 'left' | 'top' | 'bottom' | 'width'>;

/**
 * The tip for what was tapped, placed under it (above it near the bottom of the screen) and kept on screen. A second
 * tap on the same thing closes it: null.
 */
export function toggleTip(open: Tip | null, t: TipContent, r: Rect, view: { width: number; height: number }): Tip | null {
	if (open?.id === t.id) return null;
	const above = r.bottom + (t.subs?.length || t.note ? 300 : 180) > view.height;
	// Kept on screen: an aspect cell near the right edge would push the bubble off it.
	const width = Math.min(18 * 16, view.width - 32);
	const x = Math.max(8, Math.min(r.left, view.width - 8 - width));
	const ax = Math.max(12, Math.min(r.left + Math.min(r.width / 2, 26) - 6 - x, width - 24));
	return { ...t, x, y: above ? r.top - 10 : r.bottom + 10, ax, above };
}

/** `toggleTip` for a click on the element that opens it, in this window. */
export function toggleTipAt(open: Tip | null, t: TipContent, e: MouseEvent): Tip | null {
	const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
	return toggleTip(open, t, r, { width: window.innerWidth, height: window.innerHeight });
}
