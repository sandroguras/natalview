// What the browser keeps about "Your 2027": the paid Checkout session (the receipt the site asks Stripe about, in this
// browser only), the chart to come back to from Stripe's page (this tab only), and the request to open the view.
import { YEAR_SESSION } from '$lib/reading/types';

const PAID_KEY = 'natal-year-paid';
const RETURN_KEY = 'natal-year-return';

/** Set by the page when the visitor comes back from Stripe: the panel opens the year as soon as its chart is up. */
export const yearRequest = $state({ open: false });

function store(kind: 'local' | 'session'): Storage | null {
	try {
		return kind === 'local' ? localStorage : sessionStorage;
	} catch {
		return null;
	}
}

/** The paid session in this browser, or null. */
export function paidSession(): string | null {
	const s = store('local')?.getItem(PAID_KEY) ?? null;
	return s && YEAR_SESSION.test(s) ? s : null;
}

export function savePaid(session: string): void {
	try {
		store('local')?.setItem(PAID_KEY, session);
	} catch {
		// Storage blocked: the year still opens now; another visit asks to pay again.
	}
}

export function forgetPaid(): void {
	try {
		store('local')?.removeItem(PAID_KEY);
	} catch {}
}

/** The chart's link (its part after "#") to restore when Stripe sends the visitor back without it. */
export function markReturn(fragment: string): void {
	try {
		store('session')?.setItem(RETURN_KEY, fragment);
	} catch {}
}

export function takeReturn(): string | null {
	try {
		const s = store('session');
		const f = s?.getItem(RETURN_KEY) ?? null;
		s?.removeItem(RETURN_KEY);
		return f;
	} catch {
		return null;
	}
}

/**
 * Back from Stripe: "?paid=<session>" after paying, "?year=back" after leaving the payment page. Keeps the session,
 * takes both out of the address, puts the chart back after "#", and asks for the year to open. Null: nothing to do.
 */
export function comeBackFromCheckout(): 'paid' | 'back' | null {
	const q = new URLSearchParams(location.search);
	const paid = q.get('paid');
	const back = q.get('year') === 'back';
	if (!paid && !back) return null;
	if (paid && YEAR_SESSION.test(paid)) savePaid(paid);
	q.delete('paid');
	q.delete('year');
	const fragment = takeReturn();
	const search = q.toString() ? `?${q}` : '';
	const hash = location.hash || (fragment ? `#${fragment}` : '');
	history.replaceState(history.state, '', location.pathname + search + hash);
	yearRequest.open = true;
	return paid ? 'paid' : 'back';
}
