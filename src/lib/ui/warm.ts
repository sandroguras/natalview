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

/** Load the destination only on intent. An idle form or article may never need any of the other calculators. */
export function warmLink(node: HTMLAnchorElement): () => void {
	const go = () => warm(node.href);
	const events = ['pointerenter', 'pointerdown', 'focus'] as const;
	for (const e of events) node.addEventListener(e, go, { passive: true });
	return () => {
		for (const e of events) node.removeEventListener(e, go);
	};
}
