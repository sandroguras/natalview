import { preloadCode } from '$app/navigation';

/**
 * The Natal / Match / Vedic pills and the logo leave the page with a full page load (the next page starts fresh
 * and reads the form handed over). SvelteKit's own preloading skips such links, so this fetches the next page's
 * code ahead: it lands in the browser's cache and the page load that follows doesn't wait for it. The page itself
 * (its HTML) is fetched ahead by the speculation rules in src/app.html, where the browser has them.
 */
const warmed = new Set<string>();

export function warm(href: string): void {
	let path: string;
	try {
		const url = new URL(href, location.href);
		if (url.origin !== location.origin) return;
		path = url.pathname;
	} catch {
		return;
	}
	if (warmed.has(path)) return;
	warmed.add(path);
	try {
		preloadCode(path).catch(() => warmed.delete(path));
	} catch {
		warmed.delete(path);
	}
}

/** How long after the page settles the pills' pages are fetched anyway (phones have no hover to go by). */
const IDLE_AFTER_MS = 1500;

/**
 * An attachment for a link that leaves with a full page load: its page's code is fetched when the pointer comes
 * over it, a finger or the keyboard reaches it, or the page has been idle for a moment, whichever comes first.
 */
export function warmLink(node: HTMLAnchorElement): () => void {
	const go = () => warm(node.href);
	const events = ['pointerenter', 'pointerdown', 'focus'] as const;
	for (const e of events) node.addEventListener(e, go, { passive: true });
	let idle = 0;
	const timer = setTimeout(() => {
		idle = 'requestIdleCallback' in window ? requestIdleCallback(go, { timeout: 2000 }) : (setTimeout(go, 0) as unknown as number);
	}, IDLE_AFTER_MS);
	return () => {
		for (const e of events) node.removeEventListener(e, go);
		clearTimeout(timer);
		if (idle && 'cancelIdleCallback' in window) cancelIdleCallback(idle);
	};
}
