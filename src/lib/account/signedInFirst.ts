import { account } from './store.svelte';

/**
 * Runs `action` for a signed-in visitor. Signed out, the sign-in sheet opens with its own line and `action` runs
 * after an email-code sign-in (a Google sign-in leaves the page: the chart comes back, the action doesn't, and the
 * visitor taps again). While the session is still being read, it waits for that first, so a signed-in visitor is
 * never asked.
 */
export function signedInFirst(action: () => void): void {
	const go = () => (account.status === 'in' ? action() : account.openSignIn('text', action, 'text', null));
	if (account.status === 'unknown') void account.load().then(go);
	else go();
}
