/**
 * From the timing and dashboard pages to the calculator and back to the Time Explorer, without losing the selected
 * minute or the Explorer's view. The history entry holds the view and a random token. The minute, and the birth it
 * belongs to, stay in this module's memory: a reload or another tab starts afresh.
 */
import type { ShareState } from '$lib/share/link';
import { toolHash } from './explorerBridge';
import { carryExplorerView } from './explorerView';

type Birthplace = Pick<ShareState, 'date' | 'placeId' | 'lat' | 'lon'>;

/** Only the latest trip counts. */
let trip: (Birthplace & { token: string; minute: number | undefined }) | null = null;

/** Degrees. The same city can come back from the place data with slightly different coordinates. */
const NEAR = 0.01;

/** The same date and place: a corrected birth time or other settings keep the trip, another person's chart does not. */
const sameBirth = (a: Birthplace, b: Birthplace) =>
	a.date === b.date &&
	((a.placeId !== null && a.placeId === b.placeId) ||
		(Math.abs(a.lat - b.lat) < NEAR && Math.abs(a.lon - b.lon) < NEAR));

/** Remembers the minute on the way to the calculator. The result goes into that history entry's page state. */
export function startCalculatorTrip(share: Birthplace, minute: number | undefined): { calculatorTrip: string } {
	const { date, placeId, lat, lon } = share;
	const token = Math.random().toString(36).slice(2);
	trip = { token, minute, date, placeId, lat, lon };
	return { calculatorTrip: token };
}

/** Where the calculator's link to the Explorer leads on such a trip; null on any other visit or for another chart. */
export function explorerReturn(href: string, state: App.PageState, share: Birthplace) {
	if (!trip || state.calculatorTrip !== trip.token || !sameBirth(trip, share)) return null;
	const [path, fragment = ''] = href.split('#');
	return { href: path + toolHash(`#${fragment}`, { minute: trip.minute }), state: carryExplorerView(state) };
}

/** A click that opens the link in this tab. */
export const isPlainClick = (e: Pick<MouseEvent, 'button' | 'metaKey' | 'ctrlKey' | 'shiftKey' | 'altKey'>): boolean =>
	e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;

/**
 * Back or Forward between the calculator and a tool also fires "hashchange", before or after the page has switched. It
 * is not a new chart in the calculator's address.
 */
export const crossesTools = (e: Pick<HashChangeEvent, 'oldURL' | 'newURL'>): boolean =>
	[e.oldURL, e.newURL].some((url) => /\/(?:workspace|dashboard)(?:\/|$)/.test(new URL(url).pathname));
