/**
 * The floating "Get my reading" on phones: the panel's own reading button sits a screen or more below the wheel
 * there, and half the people who cast a chart never reached it. The top button reports here where it is against the
 * screen; the page shows a copy at the bottom edge that presses the real one (same topic, same view).
 */
export const readingCue = $state<{
	trigger: HTMLButtonElement | null;
	/** Where the real button is: under the bottom edge, on screen, or scrolled past. */
	where: 'below' | 'visible' | 'above';
	label: string;
	/** The page's phone layout (one column): the only one where the button can start below the screen. */
	phone: boolean;
}>({ trigger: null, where: 'visible', label: '', phone: false });

/** The page's own phone breakpoint (see the layout's media queries). */
const PHONE = '(max-width: 53.75em), (pointer: coarse) and (max-height: 32em)';

/** Watches the top reading button on every scroll, resize and layout change (a jump with Home or End included). */
export function watchReadingButton(el: HTMLButtonElement): () => void {
	readingCue.trigger = el;
	const mq = matchMedia(PHONE);
	let frame = 0;
	const measure = () => {
		frame = 0;
		const r = el.getBoundingClientRect();
		readingCue.where = r.top >= innerHeight ? 'below' : r.bottom <= 0 ? 'above' : 'visible';
		readingCue.phone = mq.matches;
	};
	const soon = () => {
		if (!frame) frame = requestAnimationFrame(measure);
	};
	const io = new IntersectionObserver(soon);
	io.observe(el);
	addEventListener('scroll', soon, { passive: true });
	addEventListener('resize', soon);
	mq.addEventListener('change', soon);
	measure();
	return () => {
		io.disconnect();
		removeEventListener('scroll', soon);
		removeEventListener('resize', soon);
		mq.removeEventListener('change', soon);
		cancelAnimationFrame(frame);
		if (readingCue.trigger === el) {
			readingCue.trigger = null;
			readingCue.where = 'visible';
		}
	};
}
