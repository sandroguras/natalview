/** The longest path a visitor may ask to come back to. */
const MAX_LENGTH = 2000;

type Flag = { checkout: 'done' | 'cancel' } | { portal: 'back' };

/**
 * Where Stripe sends the visitor back to: a path on the site's own origin with a flag the page reads (`?checkout=done`,
 * `?checkout=cancel`, `?portal=back`). The flag goes in the query, before any #fragment, which is kept. Null for
 * anything that isn't a plain path on this origin: no other host, no `//`, no backslash.
 */
export function returnUrl(origin: string, returnTo: unknown, flag: Flag): string | null {
	if (typeof returnTo !== 'string' || returnTo.length > MAX_LENGTH) return null;
	if (!returnTo.startsWith('/') || returnTo.startsWith('//') || returnTo.includes('\\')) return null;
	let url: URL;
	try {
		url = new URL(returnTo, origin);
	} catch {
		return null;
	}
	if (url.origin !== new URL(origin).origin) return null;
	const [name, value] = Object.entries(flag)[0];
	url.searchParams.set(name, value);
	return url.toString();
}
