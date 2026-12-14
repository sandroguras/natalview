// The reader's place over a reload, or Back with a real page load. Such a page starts with the empty form, much
// shorter than with the chart of its address: the browser (and SvelteKit after it) then cannot scroll as far down as
// the reader was, and Chrome keeps the questions at the bottom in view while the chart and the tables come in above
// them. So the page notes how tall it was when it is left, src/app.html makes the next one that tall before it is
// drawn (the room between the form and the questions stays empty: LearnSection.svelte), and the room goes once the
// chart is in. Kept in this tab's session storage only, by address.

/** On <html> while the room is held, with the height next to it. Both are also written out in src/app.html. */
export const ROOM_ATTR = 'data-page-room';
export const ROOM_VAR = '--page-room';
const KEY = 'natal-places';
const KEEP = 30;

/**
 * How tall the page was, and where the parts marked with `data-place` began: the tables ("data"), the questions
 * ("learn"), and on the Vedic page the navamsa and the actions under the tables (the open periods above them close).
 */
export interface PageShape {
	height: number;
	tops: Record<string, number>;
}

type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>;

function readAll(storage: Storage): Map<string, unknown> {
	try {
		const all: unknown = JSON.parse(storage.getItem(KEY) ?? '{}');
		return new Map(all && typeof all === 'object' && !Array.isArray(all) ? Object.entries(all) : []);
	} catch {
		return new Map();
	}
}

const isShape = (x: unknown): x is PageShape =>
	!!x && typeof x === 'object' && 'height' in x && typeof x.height === 'number' && 'tops' in x && !!x.tops;

/** Notes the page's shape under its address. Only the latest few are kept. */
export function keepShape(address: string, shape: PageShape, storage: Storage): void {
	try {
		const all = readAll(storage);
		all.delete(address);
		all.set(address, shape);
		storage.setItem(KEY, JSON.stringify(Object.fromEntries([...all].slice(-KEEP))));
	} catch {
		// Storage blocked: after a reload the page settles where the browser puts it, as without this.
	}
}

export function readShape(address: string, storage: Storage): PageShape | null {
	const shape = readAll(storage).get(address);
	return isShape(shape) ? shape : null;
}

/**
 * Where to scroll so the part being read stays in view: that part (the last one to begin above the upper third of the
 * window) may begin higher or lower than when the page was left, as the sky or a drawer above it is closed now.
 */
export function placeAfter(y: number, before: PageShape['tops'], now: PageShape['tops'], windowHeight: number): number {
	const read = Object.keys(before)
		.filter((part) => before[part] <= y + windowHeight / 3)
		.sort((a, b) => before[b] - before[a])[0];
	return read && read in now ? y + now[read] - before[read] : y;
}

const address = () => location.pathname + location.hash;

function pageShape(): PageShape {
	const tops: PageShape['tops'] = {};
	for (const part of document.querySelectorAll<HTMLElement>('[data-place]')) {
		// offsetTop, not where the part is drawn: the tables rise into place as they come in.
		let top = 0;
		for (let el: HTMLElement | null = part; el; el = el.offsetParent as HTMLElement | null) top += el.offsetTop;
		tops[part.dataset.place!] = top;
	}
	return { height: document.documentElement.scrollHeight, tops };
}

/** Whether this page opened as tall as it was left, and its chart is still on the way. */
export const holdsPlace = (): boolean => document.documentElement.hasAttribute(ROOM_ATTR);

/**
 * Notes the page's shape whenever it is left or hidden with a chart from its address on screen, at the moments SvelteKit
 * notes the scroll position; returns the clean-up.
 */
export function keepPlace(): () => void {
	const keep = () => {
		// Left again before the chart came in: the earlier note still holds.
		if (!location.hash || holdsPlace()) return;
		const shape = pageShape();
		if (!('data' in shape.tops)) return;
		try {
			keepShape(address(), shape, sessionStorage);
		} catch {}
	};
	// Safari leaves without a "beforeunload", and a phone may drop a hidden page without any event. Where both come, the
	// first one counts: Chrome's device mode takes its touch screen away before the second, and the page gets shorter.
	let leaving = false;
	const onLeave = () => {
		keep();
		leaving = true;
	};
	const onVisibility = () => {
		if (document.visibilityState === 'hidden' && !leaving) keep();
		else if (document.visibilityState === 'visible') leaving = false;
	};
	addEventListener('beforeunload', onLeave);
	document.addEventListener('visibilitychange', onVisibility);
	return () => {
		removeEventListener('beforeunload', onLeave);
		document.removeEventListener('visibilitychange', onVisibility);
	};
}

/** Scrolls by as much as the part being read has moved since the page had this shape; returns the shape it has now. */
function follow(before: PageShape | null): PageShape {
	const y = scrollY;
	// Measuring lays the page out while the browser's own scroll anchoring is still off (LearnSection.svelte).
	const now = pageShape();
	const to = before ? placeAfter(y, before.tops, now.tops, innerHeight) : y;
	// A pixel or two is rounding: followed, it would add up over several reloads (seen in Safari).
	if (Math.abs(to - scrollY) > 2) scrollTo({ top: to, behavior: 'instant' });
	return now;
}

/**
 * The chart of the address is on screen, or could not be opened: the held room goes, before the next frame is drawn.
 * Fonts the browser didn't have at hand still change the lines above the reader: followed once more when they are in.
 */
export function settlePlace(): void {
	if (!holdsPlace()) return;
	requestAnimationFrame(async () => {
		const root = document.documentElement;
		let before: PageShape | null = null;
		try {
			before = readShape(address(), sessionStorage);
		} catch {}
		root.style.removeProperty(ROOM_VAR);
		// The tables are simply there again, without rising into place: Safari's scroll anchoring would follow them up.
		document.querySelector<HTMLElement>('[data-place="data"]')?.style.setProperty('animation', 'none');
		const settled = follow(before);
		await document.fonts.ready;
		if (holdsPlace()) follow(settled);
		root.removeAttribute(ROOM_ATTR);
	});
}
