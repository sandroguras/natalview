/**
 * Focuses a text field the visitor just asked for (Save as, Rename). Called inside the tap itself, so iOS opens the
 * keyboard. A computer selects the text, so typing replaces it; a touch screen puts the caret at the end instead:
 * iOS draws a selection made by a script without highlight or caret, so the field looked unfocused until typing.
 *
 * The field is then brought into the part of the screen the keyboard leaves free: the keyboard slides up after the
 * focus and covered a field low on the page. visualViewport is what's visible above the keyboard.
 */
export function focusField(el: HTMLInputElement | null): void {
	if (!el) return;
	el.focus();
	if (!matchMedia('(pointer: coarse)').matches) {
		el.select();
		return;
	}
	const end = el.value.length;
	el.setSelectionRange(end, end);
	reveal(el);
	// Again once the keyboard is up: on its resize, or after its slide if the browser sends none.
	const vv = window.visualViewport;
	let done = false;
	const again = () => {
		if (done) return;
		done = true;
		vv?.removeEventListener('resize', again);
		if (document.activeElement === el) reveal(el);
	};
	vv?.addEventListener('resize', again);
	setTimeout(again, 450);
}

/** Scrolls so the field sits in the upper part of the visible area, if it is outside or near the bottom of it. */
export function reveal(el: HTMLElement): void {
	// Inside the People sheet (fixed to the screen) only the sheet's own list scrolls.
	if (el.closest('[role="dialog"]')) {
		el.scrollIntoView({ block: 'nearest' });
		return;
	}
	const vv = window.visualViewport;
	const visibleTop = vv ? vv.offsetTop : 0;
	const visibleHeight = vv ? vv.height : window.innerHeight;
	const r = el.getBoundingClientRect();
	const top = r.top - visibleTop;
	const bottom = r.bottom - visibleTop;
	if (top >= 16 && bottom <= visibleHeight - 24) return;
	const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
	window.scrollBy({ top: top - visibleHeight * 0.3, behavior: reduced ? 'auto' : 'smooth' });
}
