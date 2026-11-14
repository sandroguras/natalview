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

/**
 * Whether the view's own history entry is the current one. SvelteKit's page.state can still say so after the
 * visitor changed the "#…" by hand (that entry has no state at all): opening then pushes a new entry, so closing
 * stays on this chart instead of stepping back to the one before.
 */
const onOwnEntry = () => !!page.state.reading && history.state !== null;

/** Opens the view, remembering the button that did it so focus can go back there on close. */
export function openReadingView(from?: HTMLElement | null): void {
	opener = from ?? null;
	backPending = false;
	// The current "#…" goes along: a shared chart lives there, and an empty URL would drop it while the view is open.
	if (!onOwnEntry()) pushState(location.hash, { reading: true });
	else window.dispatchEvent(new Event(REOPEN_EVENT));
}

/** Sent when the view is asked to open while its history entry is still there (the dialog shows itself again). */
export const REOPEN_EVENT = 'reading-view-reopen';

/** True from our own history.back() until the view is opened again: a second call must never step back twice. */
let backPending = false;

/** Closes the view the way Back would, so the extra history entry goes too (once, however often it is called). */
export function closeReadingView(): void {
	if (page.state.reading && !backPending) {
		backPending = true;
		history.back();
	}
}

/** The button that opened the view last, once (focus returns to it). */
export function takeOpener(): HTMLElement | null {
	const o = opener;
	opener = null;
	return o;
}
