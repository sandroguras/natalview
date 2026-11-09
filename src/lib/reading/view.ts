// The reading view's open state lives in the page's history (SvelteKit shallow routing), so the browser's and the
// phone's Back gesture closes the view instead of leaving the site and losing the reading.
import { getContext, setContext } from 'svelte';
import { pushState } from '$app/navigation';
import { page } from '$app/state';
import type { ReadingSession } from './session.svelte';

const KEY = Symbol('reading-session');

/** The page's one reading session, for the buttons and the view deep inside the result panels. */
export const setReadingSession = (s: ReadingSession) => setContext(KEY, s);
export const getReadingSession = () => getContext<ReadingSession>(KEY);

let opener: HTMLElement | null = null;

/** Opens the view, remembering the button that did it so focus can go back there on close. */
export function openReadingView(from?: HTMLElement | null): void {
	opener = from ?? null;
	// The current "#…" goes along: a shared chart lives there, and an empty URL would drop it while the view is open.
	if (!page.state.reading) pushState(location.hash, { reading: true });
}

/** Closes the view the way Back would, so the extra history entry goes too. */
export function closeReadingView(): void {
	if (page.state.reading) history.back();
}

/** The button that opened the view last, once (focus returns to it). */
export function takeOpener(): HTMLElement | null {
	const o = opener;
	opener = null;
	return o;
}
