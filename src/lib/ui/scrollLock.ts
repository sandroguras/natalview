let held = 0;
let before = '';

/**
 * Stops the page behind an open sheet from scrolling; call the returned function when the sheet closes. Sheets can
 * stack (Sign in over My people) and close in either order: the page scrolls again only when the last one closes,
 * with the overflow it had before the first.
 */
export function lockScroll(): () => void {
	const root = document.documentElement;
	if (held++ === 0) {
		before = root.style.overflow;
		root.style.overflow = 'hidden';
	}
	let released = false;
	return () => {
		if (released) return;
		released = true;
		if (--held === 0) root.style.overflow = before;
	};
}
