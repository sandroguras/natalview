/**
 * The floating "Get my reading" on phones: the panel's own reading button sits a screen or more below the wheel
 * there, and half the people who cast a chart never reached it. The top button reports here whether it is still
 * below the screen; the page shows a copy at the bottom edge that presses the real one (same topic, same view).
 */
export const readingCue = $state<{ trigger: HTMLButtonElement | null; below: boolean; label: string }>({
	trigger: null,
	below: false,
	label: ''
});

/** Watches the top reading button: "below" while it is under the bottom edge, never once it was scrolled past. */
export function watchReadingButton(el: HTMLButtonElement): () => void {
	readingCue.trigger = el;
	const io = new IntersectionObserver(([e]) => {
		readingCue.below = !e.isIntersecting && e.boundingClientRect.top > 0;
	});
	io.observe(el);
	return () => {
		io.disconnect();
		if (readingCue.trigger === el) {
			readingCue.trigger = null;
			readingCue.below = false;
		}
	};
}
